import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/navbar";
import {
  DepartmentSpendChart,
  SeatUtilizationChart,
  WastedSpendChart,
} from "@/components/dashboard/dashboard-charts";
import { calculateMonthlyCost, getDaysUntilRenewal } from "@/lib/validations/license";
import { getCurrency, getRate, formatMoney, DEFAULT_CURRENCY } from "@/lib/currency";
import {
  Laptop,
  KeyRound,
  Calendar,
  AlertTriangle,
  TrendingDown,
  DollarSign,
  Layers,
  ArrowRight,
  ExternalLink,
  Clock,
  Building2,
  HardDrive,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import { AssetStatus, MaintenanceStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;
  const isEmployee = role === "EMPLOYEE";
  const currency = isEmployee ? DEFAULT_CURRENCY : getCurrency();
  const rate = getRate();

  // =========================================================================
  // 1. EMPLOYEE VIEW: Only assigned assets and license seats
  // =========================================================================
  if (isEmployee) {
    const [assignedAssets, assignedSeats, userRecord] = await Promise.all([
      prisma.hardwareAsset.findMany({
        where: { assignedToId: session.user.id },
        include: { vendor: true, department: true },
        orderBy: { assignedDate: "desc" },
      }),
      prisma.licenseSeat.findMany({
        where: { userId: session.user.id },
        include: { license: { include: { vendor: true } } },
        orderBy: { assignedAt: "desc" },
      }),
      prisma.user.findUnique({
        where: { id: session.user.id },
        include: { department: true },
      }),
    ]);

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Welcome Banner */}
          <div className="p-6 bg-gradient-to-r from-emerald-600/10 via-teal-600/10 to-blue-600/10 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Welcome back, {session.user.name}
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  Employee Portal
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {userRecord?.jobTitle || "Team Member"} • Department:{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {userRecord?.department?.name || "Corporate"}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-white dark:bg-slate-900 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
                <span className="text-xs text-slate-500">My Devices</span>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{assignedAssets.length}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
                <span className="text-xs text-slate-500">Active Licenses</span>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{assignedSeats.length}</p>
              </div>
            </div>
          </div>

          {/* Assigned Devices */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Laptop className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">My Assigned Hardware Devices</h2>
              </div>
              <span className="text-xs text-slate-500">{assignedAssets.length} asset(s) linked to your profile</span>
            </div>

            {assignedAssets.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 text-sm">
                No hardware assets are currently assigned to your account.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {assignedAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                          {asset.assetTag}
                        </span>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                          {asset.model}
                        </h3>
                      </div>
                      <Badge variant="success">{formatEnumLabel(asset.status)}</Badge>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex justify-between">
                        <span>Serial Number:</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">{asset.serialNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Vendor:</span>
                        <span className="text-slate-700 dark:text-slate-300">{asset.vendor?.name || "Corporate"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Assigned Since:</span>
                        <span className="text-slate-700 dark:text-slate-300">
                          {asset.assignedDate ? new Date(asset.assignedDate).toLocaleDateString() : "Active"}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                        <Link
                          href={`/assets/${asset.assetTag}`}
                          className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          <span>Report Hardware Issue &rarr;</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned SaaS Seats */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">My SaaS License Seats</h2>
              </div>
              <span className="text-xs text-slate-500">{assignedSeats.length} active seat(s)</span>
            </div>

            {assignedSeats.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 text-sm">
                No software licenses or seats are currently assigned to your account.
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3">Software Tool</th>
                        <th className="px-6 py-3">Category</th>
                        <th className="px-6 py-3">Assigned Date</th>
                        <th className="px-6 py-3">Last Active Usage</th>
                        <th className="px-6 py-3">Seat Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {assignedSeats.map((seat) => (
                        <tr key={seat.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                            {seat.license.name}
                          </td>
                          <td className="px-6 py-4 text-slate-600 dark:text-slate-400 text-xs">
                            {seat.license.category || "General"}
                          </td>
                          <td className="px-6 py-4 text-slate-600 dark:text-slate-400 text-xs">
                            {new Date(seat.assignedAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-xs">
                            {seat.lastUsedAt ? (
                              <span className="text-slate-700 dark:text-slate-300">
                                {new Date(seat.lastUsedAt).toLocaleDateString()}
                              </span>
                            ) : (
                              <span className="text-amber-600 dark:text-amber-400 italic">Never logged in</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="success">{formatEnumLabel(seat.status)}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // 2. ADMIN & IT MANAGER VIEW: Company-wide Analytics & KPI Charts
  // =========================================================================
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysFromNow = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalAssets,
    assignedAssetsCount,
    assetCostAgg,
    licenses,
    departments,
    openTicketsCount,
    warrantyExpiringSoon,
    warrantyExpired,
  ] = await Promise.all([
    prisma.hardwareAsset.count(),
    prisma.hardwareAsset.count({ where: { status: "ASSIGNED" } }),
    prisma.hardwareAsset.aggregate({ _sum: { purchaseCost: true } }),
    prisma.saaSLicense.findMany({
      include: {
        seats: { where: { status: "ACTIVE" } },
        department: true,
        vendor: true,
      },
    }),
    prisma.department.findMany({
      orderBy: { code: "asc" },
    }),
    prisma.maintenanceLog.count({
      where: {
        status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
      },
    }),
    // 1. Warranty expiring in 60 days (excluding RETIRED and DISPOSED assets), sorted by date
    prisma.hardwareAsset.findMany({
      where: {
        status: { notIn: [AssetStatus.RETIRED, AssetStatus.DISPOSED] },
        warrantyExpires: {
          gte: now,
          lte: sixtyDaysFromNow,
        },
      },
      include: {
        department: true,
        assignedTo: true,
      },
      orderBy: { warrantyExpires: "asc" },
    }),
    // 2. Warranty expired (excluding RETIRED and DISPOSED assets), sorted by date
    prisma.hardwareAsset.findMany({
      where: {
        status: { notIn: [AssetStatus.RETIRED, AssetStatus.DISPOSED] },
        warrantyExpires: {
          lt: now,
        },
      },
      include: {
        department: true,
        assignedTo: true,
      },
      orderBy: { warrantyExpires: "desc" },
    }),
  ]);

  // KPI Calculations
  const pctAssigned = totalAssets > 0 ? (assignedAssetsCount / totalAssets) * 100 : 0;
  const totalHardwareCost = Number(assetCostAgg._sum.purchaseCost || 0);

  let totalMonthlySaaS = 0;
  licenses.forEach((lic) => {
    totalMonthlySaaS += calculateMonthlyCost(Number(lic.costPerCycle), lic.billingCycle);
  });

  // -------------------------------------------------------------------------
  // Chart 1 Data: Monthly SaaS spend per department vs monthlyBudget
  // -------------------------------------------------------------------------
  const deptSpendMap: Record<string, number> = {};
  licenses.forEach((lic) => {
    const mCost = calculateMonthlyCost(Number(lic.costPerCycle), lic.billingCycle);
    if (lic.departmentId) {
      deptSpendMap[lic.departmentId] = (deptSpendMap[lic.departmentId] || 0) + mCost;
    }
  });

  const departmentChartData = departments.map((dept) => ({
    department: dept.name,
    code: dept.code,
    saasSpend: Math.round((deptSpendMap[dept.id] || 0) * 100) / 100,
    monthlyBudget: Number(dept.monthlyBudget),
  }));

  // -------------------------------------------------------------------------
  // Chart 2 Data: License seat utilization (used vs unused seats per license)
  // -------------------------------------------------------------------------
  const seatUtilizationData = licenses.map((lic) => {
    const used = lic.seats.length;
    const total = lic.totalSeats;
    const unused = Math.max(0, total - used);
    return {
      name: lic.name.length > 18 ? lic.name.substring(0, 16) + "…" : lic.name,
      usedSeats: used,
      unusedSeats: unused,
      totalSeats: total,
    };
  });

  // -------------------------------------------------------------------------
  // Chart 3 Data: Wasted spend (seats with lastUsedAt > 30 days ago)
  // -------------------------------------------------------------------------
  let totalWastedSpend = 0;

  const wastedSpendData = licenses
    .map((lic) => {
      const mCost = calculateMonthlyCost(Number(lic.costPerCycle), lic.billingCycle);
      const costPerSeat = lic.totalSeats > 0 ? mCost / lic.totalSeats : 0;
      // Stale seats: assigned but lastUsedAt older than 30 days or null
      const staleSeatsCount = lic.seats.filter(
        (s) => !s.lastUsedAt || new Date(s.lastUsedAt) < thirtyDaysAgo
      ).length;

      const wasted = Math.round(staleSeatsCount * costPerSeat * 100) / 100;
      totalWastedSpend += wasted;

      return {
        name: lic.name.length > 18 ? lic.name.substring(0, 16) + "…" : lic.name,
        wastedSpend: wasted,
        staleSeats: staleSeatsCount,
        costPerSeat,
      };
    })
    .filter((d) => d.wastedSpend > 0)
    .sort((a, b) => b.wastedSpend - a.wastedSpend);

  // -------------------------------------------------------------------------
  // Panel: Renewals due in 30 days (sorted by renewalDate ascending)
  // Excludes CANCELLED licenses; keeps EXPIRED ones as Overdue
  // -------------------------------------------------------------------------
  const renewalsDueIn30Days = licenses
    .filter(
      (lic) =>
        lic.status !== "CANCELLED" &&
        (lic.status === "EXPIRED" || new Date(lic.renewalDate) <= thirtyDaysFromNow)
    )
    .sort((a, b) => new Date(a.renewalDate).getTime() - new Date(b.renewalDate).getTime());

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Executive Operations Dashboard
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                {role.replace("_", " ")}
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Live corporate IT infrastructure analytics, amortized SaaS spend, and contract renewals
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/assets"
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm flex items-center gap-2 transition-colors"
            >
              <Laptop className="h-4 w-4" />
              <span>Hardware Fleet</span>
            </Link>
            <Link
              href="/licenses"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-2 transition-colors"
            >
              <KeyRound className="h-4 w-4" />
              <span>SaaS Subscriptions</span>
            </Link>
          </div>
        </div>

        {/* 5 Required KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* 1. Total Assets */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Total Assets</span>
              <div className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <Laptop className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
              {totalAssets}
            </p>
            <p className="text-xs text-slate-500">
              Corporate laptops &amp; computing equipment
            </p>
          </div>

          {/* 2. % Assigned */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>% Assigned</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
              {pctAssigned.toFixed(1)}%
            </p>
            <p className="text-xs text-slate-500">
              {assignedAssetsCount} of {totalAssets} devices deployed to staff
            </p>
          </div>

          {/* 3. Open Maintenance Tickets */}
          <Link
            href="/maintenance"
            className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2 hover:border-amber-400 dark:hover:border-amber-500 transition-colors block group"
          >
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span className="group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                Open Maintenance
              </span>
              <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Wrench className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">
              {openTicketsCount}
            </p>
            <p className="text-xs text-slate-500">
              Active repairs &amp; scheduled inspections
            </p>
          </Link>

          {/* 4. Total Monthly SaaS Spend */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Total Monthly SaaS Spend</span>
              <div className="h-8 w-8 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
              {formatMoney(totalMonthlySaaS, currency, { rate })}
            </p>
            <p className="text-xs text-slate-500">
              Amortized across {licenses.length} active subscriptions
            </p>
          </div>

          {/* 5. Total Hardware Purchase Cost */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Total Hardware Cost</span>
              <div className="h-8 w-8 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center">
                <HardDrive className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
              {formatMoney(totalHardwareCost, currency, { rate })}
            </p>
            <p className="text-xs text-slate-500">
              Cumulative equipment procurement value
            </p>
          </div>
        </div>

        {/* Recharts Analytics Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Monthly SaaS spend per department vs monthlyBudget */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-blue-600" />
                  Monthly SaaS Spend vs Department Budget
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Amortized software expenditure compared against allocated monthly departmental caps
                </p>
              </div>
            </div>

            <DepartmentSpendChart data={departmentChartData} />
          </div>

          {/* Chart 2: License Seat Utilization (Used vs Unused seats per license) */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-600" />
                  License Seat Utilization (Used vs Free Seats)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Breakdown of active assigned seats vs unused capacity per subscription
                </p>
              </div>
            </div>

            <SeatUtilizationChart data={seatUtilizationData} />
          </div>
        </div>

        {/* Bottom Section: Chart 3 & Renewals Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 3: Wasted Spend (stale seats > 30 days) */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-amber-500" />
                  Wasted Spend on Inactive Seats ({currency}/mo)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Seats assigned but inactive (&gt;30 days without login), valued at cost per seat
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-400">Total Wasted:</span>
                <p className="text-sm font-bold text-amber-600 font-mono">
                  {formatMoney(totalWastedSpend, currency, { rate })}/mo
                </p>
              </div>
            </div>

            <WastedSpendChart data={wastedSpendData} />
          </div>

          {/* Renewals Due in 30 Days Panel */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-red-500" />
                  Renewals Due in 30 Days ({renewalsDueIn30Days.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Subscriptions expiring soonest, sorted chronologically by renewal date
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 leading-5 bg-red-500/10 text-red-600 border border-red-200 dark:border-red-900">
                Action Required
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {renewalsDueIn30Days.map((lic) => {
                const daysUntil = getDaysUntilRenewal(lic.renewalDate);
                const monthlyCost = calculateMonthlyCost(Number(lic.costPerCycle), lic.billingCycle);

                return (
                  <div
                    key={lic.id}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-2 rounded-lg transition-colors"
                  >
                    <div className="space-y-1">
                      <Link
                        href={`/licenses/${lic.id}`}
                        className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1.5 text-sm"
                      >
                        <span>{lic.name}</span>
                        <ExternalLink className="h-3 w-3 opacity-40" />
                      </Link>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{lic.vendor?.name || "Independent"}</span>
                        <span>•</span>
                        <span>Renews: {new Date(lic.renewalDate).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {formatMoney(Number(lic.costPerCycle), currency, { rate })}
                        </div>
                        <div className="text-[10px] text-slate-400 uppercase font-mono">
                          {lic.billingCycle} ({formatMoney(monthlyCost, currency, { rate })}/mo)
                        </div>
                      </div>

                      {lic.status === "EXPIRED" || daysUntil < 0 ? (
                        <div className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold leading-5 bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-800">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          <span>Overdue</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold leading-5 bg-red-500/10 text-red-600 border border-red-200 dark:border-red-900">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          <span>{daysUntil}d</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <Link
                href="/licenses"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 inline-flex items-center gap-1"
              >
                <span>View all SaaS subscriptions</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Warranty Alerts Section: Expiring in 60 Days & Expired Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Panel 1: Warranty Expiring in 60 Days */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-500" />
                  Warranty Expiring in 60 Days ({warrantyExpiringSoon.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Active hardware assets with warranties ending within 60 days, sorted by date
                </p>
              </div>
              {warrantyExpiringSoon.length > 0 && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 leading-5 bg-amber-500/10 text-amber-600 border border-amber-200 dark:border-amber-900">
                  Expiring Soon
                </span>
              )}
            </div>

            {warrantyExpiringSoon.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs rounded-xl bg-slate-50/50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-800">
                No hardware warranties expiring in the next 60 days.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {warrantyExpiringSoon.map((asset) => {
                  const daysLeft = Math.ceil(
                    (new Date(asset.warrantyExpires!).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
                  );
                  return (
                    <div
                      key={asset.id}
                      className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-2 rounded-lg transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <Link
                          href={`/assets/${asset.assetTag}`}
                          className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1.5 text-sm"
                        >
                          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                            {asset.assetTag}
                          </span>
                          <span className="truncate">{asset.model}</span>
                          <ExternalLink className="h-3 w-3 opacity-40 shrink-0" />
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{asset.department?.name || "Corporate"}</span>
                          <span>•</span>
                          <span>
                            {asset.assignedTo
                              ? `Assigned: ${asset.assignedTo.name}`
                              : `Status: ${asset.status.replace("_", " ")}`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-slate-500 hidden sm:inline">
                          {new Date(asset.warrantyExpires!).toLocaleDateString()}
                        </span>
                        <div className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold leading-5 bg-amber-500/10 text-amber-600 border border-amber-200 dark:border-amber-900">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>{daysLeft}d left</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <Link
                href="/assets"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 inline-flex items-center gap-1"
              >
                <span>View hardware inventory</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Panel 2: Warranty Expired */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  Warranty Expired ({warrantyExpired.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Active assets with expired warranties (excluding retired and disposed), sorted by date
                </p>
              </div>
              {warrantyExpired.length > 0 && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 leading-5 bg-red-500/10 text-red-600 border border-red-200 dark:border-red-900">
                  Expired
                </span>
              )}
            </div>

            {warrantyExpired.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs rounded-xl bg-slate-50/50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-800">
                No active assets with expired warranties.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {warrantyExpired.map((asset) => {
                  return (
                    <div
                      key={asset.id}
                      className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-2 rounded-lg transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <Link
                          href={`/assets/${asset.assetTag}`}
                          className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1.5 text-sm"
                        >
                          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                            {asset.assetTag}
                          </span>
                          <span className="truncate">{asset.model}</span>
                          <ExternalLink className="h-3 w-3 opacity-40 shrink-0" />
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{asset.department?.name || "Corporate"}</span>
                          <span>•</span>
                          <span>
                            {asset.assignedTo
                              ? `Assigned: ${asset.assignedTo.name}`
                              : `Status: ${asset.status.replace("_", " ")}`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-slate-500 hidden sm:inline">
                          Expired: {new Date(asset.warrantyExpires!).toLocaleDateString()}
                        </span>
                        <div className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold leading-5 bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          <span>Expired</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <Link
                href="/assets"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 inline-flex items-center gap-1"
              >
                <span>View hardware inventory</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Currency Conversion Disclosure Note (Shown only when INR is active) */}
        {currency === "INR" && (
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-xs text-slate-500 dark:text-slate-400">
            Amounts shown in INR are converted from USD at 1 USD = {rate.toFixed(2)} INR.
          </div>
        )}
      </main>
    </div>
  );
}
