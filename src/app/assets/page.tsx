import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { AssetTable } from "@/components/assets/asset-table";
import { Laptop } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Hardware Assets",
};

export default async function AssetsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;
  if (role !== "ADMIN" && role !== "IT_MANAGER") {
    redirect("/dashboard");
  }

  // Load assets, vendors, departments, and users
  const [assets, vendors, departments, users] = await Promise.all([
    prisma.hardwareAsset.findMany({
      include: {
        vendor: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
      orderBy: { assetTag: "asc" },
    }),
    prisma.vendor.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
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
  ]);

  const mappedUsers = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    departmentName: u.department?.name,
  }));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="py-8">
        <PageContainer className="space-y-6">
          {/* Title Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Laptop className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Hardware Assets Management
                </h1>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Manage enterprise hardware, allocate laptops to employees, track returns, and control lifecycle stages.
              </p>
            </div>
          </div>

          {/* Assets Table Component */}
          <AssetTable
            initialAssets={assets}
            vendors={vendors}
            departments={departments}
            users={mappedUsers}
          />
        </PageContainer>
      </main>
    </div>
  );
}
