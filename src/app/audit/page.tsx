import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { AuditTable, SerializedAuditLogRow } from "@/components/audit/audit-table";
import { UserRole, AuditAction, Prisma } from "@prisma/client";
import { formatAuditSummary } from "@/lib/audit-format";
import { ShieldCheck, History } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Audit Trail",
};

interface AuditPageProps {
  searchParams?: {
    page?: string;
    action?: string;
    entityType?: string;
    actorId?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  };
}

export default async function AuditPage({ searchParams }: AuditPageProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login?callbackUrl=/audit");
  }

  const role = session.user.role;
  if (role !== UserRole.ADMIN && role !== UserRole.IT_MANAGER) {
    redirect("/dashboard");
  }

  // Parse filters
  const actionParam = searchParams?.action || "ALL";
  const entityTypeParam = searchParams?.entityType || "ALL";
  const actorIdParam = searchParams?.actorId || "ALL";
  const startDateParam = searchParams?.startDate || "";
  const endDateParam = searchParams?.endDate || "";
  const searchParam = searchParams?.search || "";
  const requestedPage = Math.max(1, parseInt(searchParams?.page || "1", 10) || 1);

  // Build where clause
  const where: Prisma.AuditLogWhereInput = {};

  if (actionParam !== "ALL" && Object.values(AuditAction).includes(actionParam as AuditAction)) {
    where.action = actionParam as AuditAction;
  }

  if (entityTypeParam !== "ALL") {
    where.entityType = entityTypeParam;
  }

  if (actorIdParam !== "ALL") {
    where.actorId = actorIdParam;
  }

  if (startDateParam || endDateParam) {
    where.createdAt = {};
    if (startDateParam) {
      const start = new Date(startDateParam);
      start.setHours(0, 0, 0, 0);
      where.createdAt.gte = start;
    }
    if (endDateParam) {
      const end = new Date(endDateParam);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  if (searchParam && searchParam.trim()) {
    const q = searchParam.trim();
    where.OR = [
      { entityType: { contains: q, mode: "insensitive" } },
      { entityId: { contains: q, mode: "insensitive" } },
      { actor: { name: { contains: q, mode: "insensitive" } } },
      { actor: { email: { contains: q, mode: "insensitive" } } },
    ];
  }

  // Server-side pagination calculation
  const pageSize = 25;
  const totalCount = await prisma.auditLog.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);

  // Query logs for current page
  const [logs, actors] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        OR: [
          { auditActions: { some: {} } },
          { role: { in: [UserRole.ADMIN, UserRole.IT_MANAGER] } },
        ],
      },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Target entity resolution for the 25 rows
  const assetIds = new Set<string>();
  const assetTags = new Set<string>();
  const licenseIds = new Set<string>();
  const userIds = new Set<string>();
  const departmentIds = new Set<string>();
  const vendorIds = new Set<string>();

  for (const log of logs) {
    const d = (log.details as any) || {};
    if (log.entityType === "HardwareAsset") {
      if (log.entityId) assetIds.add(log.entityId);
      if (d.assetTag) assetTags.add(d.assetTag);
    } else if (log.entityType === "SaaSLicense") {
      if (log.entityId) licenseIds.add(log.entityId);
    } else if (log.entityType === "LicenseSeat") {
      if (d.licenseId) licenseIds.add(d.licenseId);
    } else if (log.entityType === "User") {
      if (log.entityId) userIds.add(log.entityId);
      if (d.targetUserId) userIds.add(d.targetUserId);
    } else if (log.entityType === "Department") {
      if (log.entityId) departmentIds.add(log.entityId);
    } else if (log.entityType === "Vendor") {
      if (log.entityId) vendorIds.add(log.entityId);
    } else if (log.entityType === "MaintenanceLog") {
      if (d.assetTag) assetTags.add(d.assetTag);
    }
  }

  const [existingAssets, existingLicenses, existingUsers, existingDepts, existingVendors] =
    await Promise.all([
      assetIds.size > 0 || assetTags.size > 0
        ? prisma.hardwareAsset.findMany({
            where: {
              OR: [
                { id: { in: Array.from(assetIds) } },
                { assetTag: { in: Array.from(assetTags) } },
              ],
            },
            select: { id: true, assetTag: true, model: true },
          })
        : [],
      licenseIds.size > 0
        ? prisma.saaSLicense.findMany({
            where: { id: { in: Array.from(licenseIds) } },
            select: { id: true, name: true },
          })
        : [],
      userIds.size > 0
        ? prisma.user.findMany({
            where: { id: { in: Array.from(userIds) } },
            select: { id: true, name: true, email: true },
          })
        : [],
      departmentIds.size > 0
        ? prisma.department.findMany({
            where: { id: { in: Array.from(departmentIds) } },
            select: { id: true, name: true, code: true },
          })
        : [],
      vendorIds.size > 0
        ? prisma.vendor.findMany({
            where: { id: { in: Array.from(vendorIds) } },
            select: { id: true, name: true },
          })
        : [],
    ]);

  const assetMap = new Map<string, { assetTag: string; model: string }>();
  for (const a of existingAssets) {
    assetMap.set(a.id, a);
    assetMap.set(a.assetTag, a);
  }

  const licenseMap = new Map<string, { id: string; name: string }>();
  for (const l of existingLicenses) {
    licenseMap.set(l.id, l);
  }

  const userMap = new Map<string, { id: string; name: string; email: string }>();
  for (const u of existingUsers) {
    userMap.set(u.id, u);
  }

  const departmentMap = new Map<string, { id: string; name: string; code: string }>();
  for (const d of existingDepts) {
    departmentMap.set(d.id, d);
  }

  const vendorMap = new Map<string, { id: string; name: string }>();
  for (const v of existingVendors) {
    vendorMap.set(v.id, v);
  }

  // Serialize logs with target resolution and readable summary
  const serializedLogs: SerializedAuditLogRow[] = logs.map((log) => {
    const d = (log.details as any) || {};
    let target: {
      exists: boolean;
      url?: string | null;
      label: string;
      badge?: string;
    } = {
      exists: false,
      url: null,
      label: "-",
    };

    if (log.entityType === "HardwareAsset") {
      const found = assetMap.get(log.entityId) || (d.assetTag && assetMap.get(d.assetTag));
      if (found) {
        target = {
          exists: true,
          url: `/assets/${encodeURIComponent(found.assetTag)}`,
          label: found.assetTag,
        };
      } else {
        target = {
          exists: false,
          url: null,
          label: d.assetTag || "Hardware Asset",
          badge: "Deleted",
        };
      }
    } else if (log.entityType === "SaaSLicense") {
      const found = licenseMap.get(log.entityId);
      if (found) {
        target = {
          exists: true,
          url: `/licenses/${encodeURIComponent(found.id)}`,
          label: found.name,
        };
      } else {
        target = {
          exists: false,
          url: null,
          label: d.name || "SaaS License",
          badge: "Deleted",
        };
      }
    } else if (log.entityType === "LicenseSeat") {
      const found = d.licenseId && licenseMap.get(d.licenseId);
      if (found) {
        target = {
          exists: true,
          url: `/licenses/${encodeURIComponent(found.id)}`,
          label: `${found.name} (Seat)`,
        };
      } else {
        target = {
          exists: false,
          url: null,
          label: d.licenseName ? `${d.licenseName} (Seat)` : "License Seat",
          badge: "Deleted",
        };
      }
    } else if (log.entityType === "User") {
      const found = userMap.get(log.entityId) || (d.targetUserId && userMap.get(d.targetUserId));
      if (found) {
        target = {
          exists: true,
          url: `/users/${encodeURIComponent(found.id)}`,
          label: found.name,
        };
      } else {
        target = {
          exists: false,
          url: null,
          label: d.targetUserName || "User Account",
          badge: "Deleted",
        };
      }
    } else if (log.entityType === "Department") {
      const found = departmentMap.get(log.entityId);
      if (found) {
        target = {
          exists: true,
          url: `/departments`,
          label: `${found.name} (${found.code})`,
        };
      } else {
        target = {
          exists: false,
          url: null,
          label: d.name ? `${d.name} (${d.code || "Dept"})` : "Department",
          badge: "Deleted",
        };
      }
    } else if (log.entityType === "Vendor") {
      const found = vendorMap.get(log.entityId);
      if (found) {
        target = {
          exists: true,
          url: `/vendors`,
          label: found.name,
        };
      } else {
        target = {
          exists: false,
          url: null,
          label: d.name || "Vendor",
          badge: "Deleted",
        };
      }
    } else if (log.entityType === "MaintenanceLog") {
      const found = d.assetTag && assetMap.get(d.assetTag);
      if (found) {
        target = {
          exists: true,
          url: `/assets/${encodeURIComponent(found.assetTag)}`,
          label: `${found.assetTag} (Maintenance)`,
        };
      } else {
        target = {
          exists: false,
          url: null,
          label: d.assetTag ? `${d.assetTag} (Maintenance)` : "Maintenance Ticket",
        };
      }
    }

    return {
      id: log.id,
      createdAt: log.createdAt.toISOString(),
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      summary: formatAuditSummary(log),
      actor: log.actor
        ? {
            id: log.actor.id,
            name: log.actor.name,
            email: log.actor.email,
            role: log.actor.role,
          }
        : null,
      target,
    };
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="py-8">
        <PageContainer className="space-y-6">
          {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shadow-sm">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Audit Trail &amp; Activity Logs
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Immutable, append-only security logs of all system events, asset assignments, and status changes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 shadow-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>
                Read-Only Compliance Log ({totalCount} total events)
              </span>
            </div>
          </div>
        </div>

        {/* Audit Table with Server-Side Pagination and Filtering */}
        <AuditTable
          logs={serializedLogs}
          totalCount={totalCount}
          currentPage={currentPage}
          pageSize={pageSize}
          totalPages={totalPages}
          actors={actors}
          currentFilters={{
            action: actionParam,
            entityType: entityTypeParam,
            actorId: actorIdParam,
            startDate: startDateParam,
            endDate: endDateParam,
            search: searchParam,
          }}
        />
        </PageContainer>
      </main>
    </div>
  );
}
