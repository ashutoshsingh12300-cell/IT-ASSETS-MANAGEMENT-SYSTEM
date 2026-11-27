import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { UserDetailView } from "@/components/users/user-detail-view";
import { SeatStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: UserDetailPageProps) {
  const user = await prisma.user.findUnique({
    where: { id: params.id },
    select: { name: true },
  });
  return {
    title: user ? `${user.name} - Employee Profile` : "Employee Profile",
  };
}

interface UserDetailPageProps {
  params: {
    id: string;
  };
}

export default async function UserDetailPage({ params }: UserDetailPageProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;
  if (role !== "ADMIN" && role !== "IT_MANAGER") {
    redirect("/dashboard");
  }

  const [user, departments] = await Promise.all([
    prisma.user.findUnique({
      where: { id: params.id },
      include: {
        department: true,
        assignedAssets: {
          include: {
            vendor: { select: { id: true, name: true } },
          },
          orderBy: { assignedDate: "desc" },
        },
        licenseSeats: {
          where: { status: SeatStatus.ACTIVE },
          include: {
            license: {
              include: {
                vendor: { select: { id: true, name: true } },
              },
            },
          },
          orderBy: { assignedAt: "desc" },
        },
      },
    }),
    prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!user) {
    notFound();
  }

  // Fetch recent audit logs for this user (where user was actor or target of offboarding/assignment)
  const auditLogs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { entityId: user.id },
        { actorId: user.id },
      ],
    },
    take: 15,
    orderBy: { createdAt: "desc" },
    include: {
      actor: { select: { name: true, email: true } },
    },
  });

  // Plain JSON serialization to avoid React Server-to-Client Decimal/Date warnings
  const serializedUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    jobTitle: user.jobTitle,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    department: user.department
      ? {
          id: user.department.id,
          name: user.department.name,
          code: user.department.code,
        }
      : null,
  };

  const serializedAssets = user.assignedAssets.map((asset) => ({
    id: asset.id,
    assetTag: asset.assetTag,
    serialNumber: asset.serialNumber,
    model: asset.model,
    type: asset.type,
    status: asset.status,
    location: asset.location,
    assignedDate: asset.assignedDate ? asset.assignedDate.toISOString() : null,
    vendor: asset.vendor ? { name: asset.vendor.name } : null,
  }));

  const serializedSeats = user.licenseSeats.map((seat) => ({
    id: seat.id,
    licenseId: seat.licenseId,
    assignedDate: seat.assignedAt.toISOString(),
    lastUsedAt: seat.lastUsedAt ? seat.lastUsedAt.toISOString() : null,
    license: {
      id: seat.license.id,
      name: seat.license.name,
      category: seat.license.category,
      billingCycle: seat.license.billingCycle,
      costPerCycle: Number(seat.license.costPerCycle),
      renewalDate: seat.license.renewalDate.toISOString(),
      vendor: seat.license.vendor ? { name: seat.license.vendor.name } : null,
    },
  }));

  const serializedLogs = auditLogs.map((log) => ({
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    createdAt: log.createdAt.toISOString(),
    details: log.details,
    actor: log.actor ? { name: log.actor.name, email: log.actor.email } : null,
  }));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="py-8">
        <PageContainer>
          <UserDetailView
            user={serializedUser}
            assignedAssets={serializedAssets}
            licenseSeats={serializedSeats}
            recentAuditLogs={serializedLogs}
            isAdmin={role === "ADMIN"}
            departments={departments}
            currentUserId={session.user.id}
          />
        </PageContainer>
      </main>
    </div>
  );
}