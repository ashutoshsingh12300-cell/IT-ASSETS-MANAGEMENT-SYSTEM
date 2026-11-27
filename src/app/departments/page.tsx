import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { DepartmentTable } from "@/components/departments/department-table";
import { Building2 } from "lucide-react";
import { UserRole } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Departments",
};

export default async function DepartmentsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login?callbackUrl=/departments");
  }

  // Admin-only access
  if (session.user.role !== UserRole.ADMIN) {
    redirect("/dashboard");
  }

  const rawDepartments = await prisma.department.findMany({
    include: {
      _count: {
        select: {
          users: true,
          hardwareAssets: true,
          saasLicenses: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const serializedDepartments = rawDepartments.map((d) => ({
    id: d.id,
    name: d.name,
    code: d.code,
    costCenter: d.costCenter,
    monthlyBudget: Number(d.monthlyBudget),
    usersCount: d._count.users,
    hardwareAssetsCount: d._count.hardwareAssets,
    saasLicensesCount: d._count.saasLicenses,
  }));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="py-8">
        <PageContainer className="space-y-6">
          {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Department Management
              </h1>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Configure organizational departments, cost centers, and monthly IT spend allocations.
            </p>
          </div>
        </div>

        {/* Departments Table */}
        <DepartmentTable departments={serializedDepartments} />
        </PageContainer>
      </main>
    </div>
  );
}
