import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { LicenseDetail } from "@/components/licenses/license-detail";
import { SeatStatus } from "@prisma/client";
import { formatAuditSummary } from "@/lib/audit-format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LicenseDetailPageProps) {
  const license = await prisma.saaSLicense.findUnique({
    where: { id: params.id },
    select: { name: true },
  });
  return {
    title: license ? `${license.name} - License Details` : "License Details",
  };
}

interface LicenseDetailPageProps {
  params: {
    id: string;
  };
}

export default async function LicenseDetailPage({ params }: LicenseDetailPageProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;
  if (role !== "ADMIN" && role !== "IT_MANAGER") {
    redirect("/dashboard");
  }

  const license = await prisma.saaSLicense.findUnique({
    where: { id: params.id },
    include: {
      vendor: true,
      department: true,
      seats: {
        where: { status: SeatStatus.ACTIVE },
        include: {
          user: {
            include: { department: true },
          },
        },
        orderBy: { assignedAt: "desc" },
      },
    },
  });

  if (!license) {
    notFound();
  }

  // Get active assigned user IDs for this license
  const assignedUserIds = license.seats.map((s) => s.userId);

  // Available users for assignment (users who don't already have an active seat and are active employees)
  const availableUsers = await prisma.user.findMany({
    where: {
      id: { notIn: assignedUserIds },
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      department: { select: { name: true } },
    },
    orderBy: { name: "asc" },
  });

  const [vendors, departments] = await Promise.all([
    prisma.vendor.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.department.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const mappedAvailableUsers = availableUsers.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    departmentName: u.department?.name,
  }));

  const rawAuditLogs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { entityId: license.id },
        { details: { path: ["licenseId"], equals: license.id } },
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
          <LicenseDetail
            license={license}
            availableUsers={mappedAvailableUsers}
            vendors={vendors}
            departments={departments}
            recentAuditLogs={recentAuditLogs}
          />
        </PageContainer>
      </main>
    </div>
  );
}
