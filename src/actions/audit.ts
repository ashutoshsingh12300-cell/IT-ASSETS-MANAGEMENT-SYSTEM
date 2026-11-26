"use server";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/authz";
import { UserRole, AuditAction, Prisma } from "@prisma/client";
import { formatAuditSummary } from "@/lib/audit-format";
import { handleActionError } from "@/lib/action-errors";

export interface AuditFilterParams {
  action?: string;
  entityType?: string;
  actorId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface ExportedAuditRow {
  id: string;
  timestamp: string;
  actorName: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  targetName: string;
  summary: string;
}

export async function exportFilteredAuditLogs(filters: AuditFilterParams = {}): Promise<{
  success: boolean;
  error?: string;
  data?: ExportedAuditRow[];
}> {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }

    const { action, entityType, actorId, startDate, endDate, search } = filters;
    const where: Prisma.AuditLogWhereInput = {};

    if (action && action !== "ALL" && Object.values(AuditAction).includes(action as AuditAction)) {
      where.action = action as AuditAction;
    }

    if (entityType && entityType !== "ALL") {
      where.entityType = entityType;
    }

    if (actorId && actorId !== "ALL") {
      where.actorId = actorId;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        where.createdAt.gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { entityType: { contains: q, mode: "insensitive" } },
        { entityId: { contains: q, mode: "insensitive" } },
        { actor: { name: { contains: q, mode: "insensitive" } } },
        { actor: { email: { contains: q, mode: "insensitive" } } },
      ];
    }

    const logs = await prisma.auditLog.findMany({
      where,
      take: 10000,
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Collect IDs for target resolution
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

    const licenseMap = new Map<string, { name: string }>();
    for (const l of existingLicenses) {
      licenseMap.set(l.id, l);
    }

    const userMap = new Map<string, { name: string; email: string }>();
    for (const u of existingUsers) {
      userMap.set(u.id, u);
    }

    const departmentMap = new Map<string, { name: string; code: string }>();
    for (const d of existingDepts) {
      departmentMap.set(d.id, d);
    }

    const vendorMap = new Map<string, { name: string }>();
    for (const v of existingVendors) {
      vendorMap.set(v.id, v);
    }

    const exportRows: ExportedAuditRow[] = logs.map((log) => {
      const d = (log.details as any) || {};
      let targetName = "-";

      if (log.entityType === "HardwareAsset") {
        const found = assetMap.get(log.entityId) || (d.assetTag && assetMap.get(d.assetTag));
        targetName = found ? found.assetTag : d.assetTag ? `${d.assetTag} (Deleted)` : "Hardware Asset (Deleted)";
      } else if (log.entityType === "SaaSLicense") {
        const found = licenseMap.get(log.entityId);
        targetName = found ? found.name : d.name ? `${d.name} (Deleted)` : "SaaS License (Deleted)";
      } else if (log.entityType === "LicenseSeat") {
        const found = d.licenseId && licenseMap.get(d.licenseId);
        targetName = found ? `${found.name} (Seat)` : d.licenseName ? `${d.licenseName} (Seat, Deleted)` : "License Seat";
      } else if (log.entityType === "User") {
        const found = userMap.get(log.entityId) || (d.targetUserId && userMap.get(d.targetUserId));
        targetName = found ? found.name : d.targetUserName ? `${d.targetUserName} (Deleted)` : "User";
      } else if (log.entityType === "Department") {
        const found = departmentMap.get(log.entityId);
        targetName = found ? `${found.name} (${found.code})` : d.name ? `${d.name} (Deleted)` : "Department";
      } else if (log.entityType === "Vendor") {
        const found = vendorMap.get(log.entityId);
        targetName = found ? found.name : d.name ? `${d.name} (Deleted)` : "Vendor";
      } else if (log.entityType === "MaintenanceLog") {
        const found = d.assetTag && assetMap.get(d.assetTag);
        targetName = found ? `${found.assetTag} (Maintenance)` : d.assetTag ? `${d.assetTag} (Maintenance)` : "Maintenance Log";
      }

      return {
        id: log.id,
        timestamp: new Date(log.createdAt).toISOString(),
        actorName: log.actor?.name || "System",
        actorEmail: log.actor?.email || "system@internal",
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        targetName,
        summary: formatAuditSummary(log),
      };
    });

    return { success: true, data: exportRows };
  } catch (error: any) {
    return handleActionError(error, "Failed to export audit logs");
  }
}
