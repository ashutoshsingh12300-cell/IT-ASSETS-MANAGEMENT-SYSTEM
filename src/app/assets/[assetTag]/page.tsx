import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { AssetDetailView } from "@/components/assets/asset-detail-view";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import { formatAuditSummary } from "@/lib/audit-format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: AssetPageProps) {
  return {
    title: `${params.assetTag} - Asset Details`,
  };
}

interface AssetPageProps {
  params: {
    assetTag: string;
  };
}

export default async function AssetPage({ params }: AssetPageProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect(`/login?callbackUrl=/assets/${params.assetTag}`);
  }

  const role = session.user.role;
  const isAdminOrManager = role === "ADMIN" || role === "IT_MANAGER";

  const asset = await prisma.hardwareAsset.findUnique({
    where: { assetTag: params.assetTag },
    include: {
      vendor: true,
      department: true,
      assignedTo: {
        select: {
          id: true,
          name: true,
          email: true,
          jobTitle: true,
          department: { select: { name: true } },
        },
      },
      maintenanceLogs: {
        include: {
          reportedBy: { select: { id: true, name: true, email: true } },
          performedBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: { startDate: "desc" },
      },
    },
  });

  if (!asset) {
    notFound();
  }

  // Employee Scope Check: Employees can only view their own assigned hardware
  if (!isAdminOrManager && asset.assignedToId !== session.user.id) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <main className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-amber-500/10 text-amber-600 mb-2">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Asset Access Restricted
          </h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Hardware asset <span className="font-mono font-bold">{params.assetTag}</span> is not assigned to your profile. As an employee, you can only inspect devices allocated directly to you.
          </p>
          <div className="pt-4">
            <Link
              href="/dashboard"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Return to My Dashboard</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Fetch users, vendors, departments, and IT technicians for modals if Admin or Manager
  let users: any[] = [];
  let vendors: any[] = [];
  let departments: any[] = [];
  let itUsers: any[] = [];

  if (isAdminOrManager) {
    const [u, v, d, it] = await Promise.all([
      prisma.user.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          email: true,
          department: { select: { name: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.vendor.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
      prisma.department.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
      prisma.user.findMany({
        where: { role: { in: [UserRole.ADMIN, UserRole.IT_MANAGER] }, isActive: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
    ]);

    users = u.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      departmentName: user.department?.name,
    }));
    vendors = v;
    departments = d;
    itUsers = it;
  }

  const maintenanceTicketIds = asset.maintenanceLogs.map((m) => m.id);
  const rawAuditLogs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { entityId: asset.id },
        { entityId: { in: maintenanceTicketIds } },
        { details: { path: ["assetTag"], equals: asset.assetTag } },
      ],
    },
    take: 20,
    orderBy: { createdAt: "desc" },
    include: {
      actor: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  const recentAuditLogs = rawAuditLogs.map((log) => ({
    id: log.id,
    createdAt: log.createdAt.toISOString(),
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    details: log.details,
    actor: log.actor,
    summary: formatAuditSummary(log),
  }));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="py-8">
        <PageContainer>
          <AssetDetailView
            asset={asset}
            isAdminOrManager={isAdminOrManager}
            currentUserId={session.user.id}
            users={users}
            vendors={vendors}
            departments={departments}
            itUsers={itUsers}
            recentAuditLogs={JSON.parse(JSON.stringify(recentAuditLogs))}
          />
        </PageContainer>
      </main>
    </div>
  );
}
