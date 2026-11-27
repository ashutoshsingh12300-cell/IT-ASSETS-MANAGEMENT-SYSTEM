import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import { PageContainer } from "@/components/layout/page-container";
import { VendorTable } from "@/components/vendors/vendor-table";
import { Store } from "lucide-react";
import { UserRole } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Vendors",
};

export default async function VendorsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login?callbackUrl=/vendors");
  }

  const role = session.user.role;
  if (role !== UserRole.ADMIN && role !== UserRole.IT_MANAGER) {
    redirect("/dashboard");
  }

  const rawVendors = await prisma.vendor.findMany({
    include: {
      _count: {
        select: {
          hardwareAssets: true,
          saasLicenses: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const serializedVendors = rawVendors.map((v) => ({
    id: v.id,
    name: v.name,
    contactName: v.contactName,
    email: v.email,
    phone: v.phone,
    website: v.website,
    address: v.address,
    hardwareAssetsCount: v._count.hardwareAssets,
    saasLicensesCount: v._count.saasLicenses,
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
              <Store className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Vendor &amp; Supplier Management
              </h1>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Maintain hardware suppliers, SaaS platform vendors, contacts, and support channels.
            </p>
          </div>
        </div>

        {/* Vendors Table */}
        <VendorTable vendors={serializedVendors} />
        </PageContainer>
      </main>
    </div>
  );
}
