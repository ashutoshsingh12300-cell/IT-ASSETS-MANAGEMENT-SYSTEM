"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import {
  calculateMonthlyCost,
  getDaysUntilRenewal,
} from "@/lib/validations/license";
import {
  AssignSeatModal,
  RevokeSeatModal,
  LicenseFormModal,
} from "@/components/licenses/license-modals";
import { SeatUsageImportModal } from "@/components/licenses/seat-usage-import-modal";
import { markSeatUsedToday } from "@/actions/licenses";
import { useCurrency } from "@/providers/currency-provider";
import { useToast } from "@/components/ui/toast";
import {
  ArrowLeft,
  KeyRound,
  Calendar,
  AlertTriangle,
  UserPlus,
  UserMinus,
  Pencil,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  Layers,
  History,
  Upload,
} from "lucide-react";

interface LicenseDetailProps {
  license: any;
  availableUsers: { id: string; name: string; email: string; departmentName?: string }[];
  vendors: { id: string; name: string }[];
  departments: { id: string; name: string }[];
  recentAuditLogs?: any[];
}

export function LicenseDetail({
  license,
  availableUsers,
  vendors,
  departments,
  recentAuditLogs = [],
}: LicenseDetailProps) {
  const { format } = useCurrency();
  const { toast } = useToast();
  const router = useRouter();
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
  const [seatToRevoke, setSeatToRevoke] = useState<any | null>(null);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
  const [isUpdatingSeat, setIsUpdatingSeat] = useState<string | null>(null);

  const handleMarkUsedToday = async (seatId: string) => {
    try {
      setIsUpdatingSeat(seatId);
      const res = await markSeatUsedToday(seatId);
      if (!res.success) {
        toast({
          title: "Update Failed",
          description: res.error || "Failed to mark seat as used today.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Seat Updated",
          description: "Seat activity timestamp updated to today.",
          variant: "success",
        });
        router.refresh();
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingSeat(null);
    }
  };

  const activeSeats = license.seats.filter((s: any) => s.status === "ACTIVE");
  const usedSeats = activeSeats.length;
  const totalSeats = license.totalSeats;
  const availableSeatsCount = Math.max(0, totalSeats - usedSeats);
  const pct = Math.min(100, Math.round((usedSeats / totalSeats) * 100));

  const monthlyCost = calculateMonthlyCost(
    Number(license.costPerCycle),
    license.billingCycle
  );
  const costPerSeat = totalSeats > 0 ? monthlyCost / totalSeats : 0;

  const daysUntil = getDaysUntilRenewal(license.renewalDate);
  const expiring = daysUntil <= 30 && daysUntil >= 0;

  return (
    <div className="space-y-8">
      {/* Back button & Action controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/licenses"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Subscriptions</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Subscription</span>
          </button>

          <button
            onClick={() => setIsAssignModalOpen(true)}
            disabled={availableSeatsCount === 0}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Allocate Seat</span>
          </button>
        </div>
      </div>

      {/* Main License Overview Card */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {license.name}
              </h1>
              <Badge variant="outline">{formatEnumLabel(license.status)}</Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Vendor: <span className="font-semibold text-slate-700 dark:text-slate-300">{license.vendor?.name || "Independent"}</span> • Category: <span className="font-semibold text-slate-700 dark:text-slate-300">{license.category || "General"}</span> • Department: <span className="font-semibold text-slate-700 dark:text-slate-300">{license.department?.name || "Corporate"}</span>
            </p>
          </div>

          {/* Expiring Soon Alert */}
          {expiring ? (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Contract renewal due in {daysUntil} days!</span>
            </div>
          ) : (
            <div className="text-right text-xs text-slate-500">
              <span>Next Renewal: </span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {new Date(license.renewalDate).toLocaleDateString()}
              </span>
            </div>
          )}
        </div>

        {/* Financial & Capacity Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5 text-blue-600" />
              Monthly-Equivalent Spend
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-white font-mono">
              {format(monthlyCost)}
              <span className="text-xs text-slate-400 font-normal"> / mo</span>
            </p>
            <p className="text-[11px] text-slate-400">
              ≈ {format(costPerSeat)} / seat / mo
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-indigo-600" />
              Billed Per Cycle ({license.billingCycle})
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-white font-mono">
              {format(Number(license.costPerCycle))}
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-purple-600" />
              Seat Occupancy
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {usedSeats} / {totalSeats}{" "}
              <span className="text-xs text-slate-400 font-normal">({pct}%)</span>
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Available Free Seats
            </span>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {availableSeatsCount} seats
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2 pt-2">
          <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>Seat Utilization Progress</span>
            <span className="font-mono">{pct}% allocated</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
            <div
              className={`h-3 rounded-full transition-all ${
                pct >= 90
                  ? "bg-red-500"
                  : pct >= 75
                  ? "bg-amber-500"
                  : "bg-blue-600"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400">
            {availableSeatsCount > 0
              ? `${availableSeatsCount} seats available for assignment without increasing contract tier.`
              : "All seats are occupied. Assignment requests will be rejected by the transaction guard until seats are revoked or total capacity is increased."}
          </p>
        </div>
      </div>

      {/* Allocated Seats Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Allocated License Seats ({activeSeats.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Employees currently assigned an active seat for {license.name}.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsUsageModalOpen(true)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <Upload className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Import usage CSV</span>
            </button>
            <button
              onClick={() => setIsAssignModalOpen(true)}
              disabled={availableSeatsCount === 0}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Allocate Seat</span>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Team Member</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Assigned Date</th>
                  <th className="px-5 py-3">Last Active Usage</th>
                  <th className="px-5 py-3 min-w-[110px]">Seat Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeSeats.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500 text-xs">
                      No active seats assigned yet. Click &quot;Allocate Seat&quot; to assign employees.
                    </td>
                  </tr>
                ) : (
                  activeSeats.map((seat: any) => {
                    const daysSinceUsed = seat.lastUsedAt
                      ? Math.floor((Date.now() - new Date(seat.lastUsedAt).getTime()) / (1000 * 60 * 60 * 24))
                      : null;
                    const isStale = daysSinceUsed !== null && daysSinceUsed > 45;

                    return (
                      <tr
                        key={seat.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* Member */}
                        <td className="px-5 py-3.5 max-w-[200px]">
                          <div
                            className="font-semibold text-slate-900 dark:text-white truncate"
                            title={seat.user.name}
                          >
                            {seat.user.name}
                          </div>
                          <div
                            className="text-xs text-slate-400 truncate"
                            title={seat.user.email}
                          >
                            {seat.user.email}
                          </div>
                        </td>

                        {/* Department */}
                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                          {seat.user.department?.name || "Corporate"}
                        </td>

                        {/* Assigned Date */}
                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                          {new Date(seat.assignedAt).toLocaleDateString()}
                        </td>

                        {/* Last Usage */}
                        <td className="px-5 py-3.5 text-xs">
                          {seat.lastUsedAt ? (
                            <div>
                              <span className={isStale ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-slate-700 dark:text-slate-300"}>
                                {new Date(seat.lastUsedAt).toLocaleDateString()}
                              </span>
                              {isStale && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-200 dark:border-amber-800 whitespace-nowrap shrink-0">
                                  {daysSinceUsed}d ago (Stale)
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Never logged in</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-5 py-3.5 min-w-[110px]">
                          <Badge variant="success">{formatEnumLabel(seat.status)}</Badge>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              title="Mark seat as used today"
                              disabled={isUpdatingSeat === seat.id}
                              onClick={() => handleMarkUsedToday(seat.id)}
                              className="px-2.5 py-1 text-xs font-semibold rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 transition-colors inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{isUpdatingSeat === seat.id ? "Updating..." : "Mark used today"}</span>
                            </button>
                            <button
                              title="Revoke Seat Allocation"
                              onClick={() => {
                                setSeatToRevoke(seat);
                                setIsRevokeModalOpen(true);
                              }}
                              className="px-2.5 py-1 text-xs font-semibold rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors inline-flex items-center gap-1"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                              <span>Revoke</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Activity Timeline Section (last 20 entries) */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Activity
              </h2>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              Last {Math.min(20, recentAuditLogs.length)} {recentAuditLogs.length === 1 ? "entry" : "entries"}
            </span>
          </div>

          {recentAuditLogs.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              No activity logged for this SaaS license yet.
            </p>
          ) : (
            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
              {recentAuditLogs.map((log: any) => {
                const actionColor =
                  log.action === "ASSIGN"
                    ? "bg-indigo-500"
                    : log.action === "RETURN"
                    ? "bg-amber-500"
                    : log.action === "STATUS_CHANGE"
                    ? "bg-purple-500"
                    : log.action === "CREATE"
                    ? "bg-emerald-500"
                    : log.action === "DELETE"
                    ? "bg-red-500"
                    : "bg-blue-500";

                const badgeClass =
                  log.action === "ASSIGN"
                    ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800"
                    : log.action === "RETURN"
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800"
                    : log.action === "STATUS_CHANGE"
                    ? "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800"
                    : log.action === "CREATE"
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                    : log.action === "DELETE"
                    ? "bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800"
                    : "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800";

                return (
                  <div key={log.id} className="relative group text-xs">
                    {/* Timeline dot */}
                    <span
                      className={`absolute -left-6 top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white dark:ring-slate-900 ${actionColor}`}
                    />

                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${badgeClass}`}
                        >
                          {log.action}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {log.actor?.name || "System"}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                      {log.summary ||
                        (log.details?.event
                          ? `${log.details.event} - ${log.details.title || ""}`
                          : `${log.action} on ${log.entityType}`)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AssignSeatModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        license={license}
        availableUsers={availableUsers}
      />

      <RevokeSeatModal
        isOpen={isRevokeModalOpen}
        onClose={() => setIsRevokeModalOpen(false)}
        seat={seatToRevoke}
      />

      <LicenseFormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        licenseToEdit={license}
        vendors={vendors}
        departments={departments}
      />

      <SeatUsageImportModal
        isOpen={isUsageModalOpen}
        onClose={() => {
          setIsUsageModalOpen(false);
          router.refresh();
        }}
        license={license}
        activeSeats={activeSeats}
      />
    </div>
  );
}
