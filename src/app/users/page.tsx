import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { UserTable } from "@/components/users/user-table";
import { Users } from "lucide-react";
import { SeatStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Users & Offboarding",
};

export default async function UsersDirectoryPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;
  if (role !== "ADMIN" && role !== "IT_MANAGER") {
    redirect("/dashboard");
  }

  const [users, departments] = await Promise.all([
    prisma.user.findMany({
      include: {
        department: {
          select: { id: true, name: true, code: true },
        },
        assignedAssets: {
          select: {
            id: true,
            assetTag: true,
            model: true,
            type: true,
            serialNumber: true,
          },
        },
        licenseSeats: {
          where: { status: SeatStatus.ACTIVE },
          select: {
            id: true,
            license: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Serialize users for client component
  const serializedUsers = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    jobTitle: u.jobTitle,
    role: u.role,
    isActive: u.isActive,
    department: u.department,
    assignedAssetsCount: u.assignedAssets.length,
    licenseSeatsCount: u.licenseSeats.length,
    assignedAssets: u.assignedAssets,
    licenseSeats: u.licenseSeats,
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
              <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Employee IT Directory &amp; Offboarding
              </h1>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Track hardware custody and SaaS licenses held across company staff. Perform 1-click atomic offboardings.
            </p>
          </div>
        </div>

        {/* User Directory Table with Filters and Offboard Modal */}
        <UserTable
          users={serializedUsers}
          departments={departments}
          isAdmin={role === "ADMIN"}
        />
        </PageContainer>
      </main>
    </div>
  );
}