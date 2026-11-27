import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { LicenseTable } from "@/components/licenses/license-table";
import { KeyRound } from "lucide-react";
import { SeatStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "SaaS Licenses",
};

export default async function LicensesPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;
  if (role !== "ADMIN" && role !== "IT_MANAGER") {
    redirect("/dashboard");
  }

  const [rawLicenses, vendors, departments] = await Promise.all([
    prisma.saaSLicense.findMany({
      include: {
        vendor: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
        seats: {
          where: { status: SeatStatus.ACTIVE },
          select: { id: true },
        },
      },
      orderBy: { renewalDate: "asc" },
    }),
    prisma.vendor.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const licenses = rawLicenses.map((lic) => ({
    ...lic,
    _count: { seats: lic.seats.length },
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
              <KeyRound className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                SaaS Licenses &amp; Subscriptions
              </h1>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Monitor subscription costs, seat occupancy progress, expiring renewals, and departmental allocation.
            </p>
          </div>
        </div>

        {/* License Table */}
        <LicenseTable
          initialLicenses={licenses}
          vendors={vendors}
          departments={departments}
        />
        </PageContainer>
      </main>
    </div>
  );
}
