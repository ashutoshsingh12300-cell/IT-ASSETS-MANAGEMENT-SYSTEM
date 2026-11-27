import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { MaintenanceTable } from "@/components/maintenance/maintenance-table";
import { Wrench } from "lucide-react";
import { UserRole } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Maintenance",
};

export default async function MaintenancePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login?callbackUrl=/maintenance");
  }

  const role = session.user.role;
  if (role !== "ADMIN" && role !== "IT_MANAGER") {
    redirect("/dashboard");
  }

  // Fetch all maintenance tickets, hardware assets, and IT staff users
  const [tickets, assets, itUsers] = await Promise.all([
    prisma.maintenanceLog.findMany({
      include: {
        asset: {
          select: {
            id: true,
            assetTag: true,
            model: true,
            serialNumber: true,
            status: true,
            assignedTo: {
              select: { name: true, email: true },
            },
          },
        },
        reportedBy: {
          select: { id: true, name: true, email: true },
        },
        performedBy: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { startDate: "desc" },
    }),
    prisma.hardwareAsset.findMany({
      select: { id: true, assetTag: true, model: true },
      orderBy: { assetTag: "asc" },
    }),
    prisma.user.findMany({
      where: {
        role: { in: [UserRole.ADMIN, UserRole.IT_MANAGER] },
        isActive: true,
      },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="py-8">
        <PageContainer className="space-y-6">
          {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Wrench className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Hardware Maintenance &amp; Repair Hub
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Track diagnostic tickets, service orders, preventative checkups, and repair costs across your fleet
            </p>
          </div>
        </div>

        {/* Maintenance Table View */}
        <MaintenanceTable
          initialTickets={tickets as any}
          assets={assets}
          itUsers={itUsers}
        />
        </PageContainer>
      </main>
    </div>
  );
}
