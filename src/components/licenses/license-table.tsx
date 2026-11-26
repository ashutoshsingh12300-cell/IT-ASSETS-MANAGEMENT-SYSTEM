"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import {
  calculateMonthlyCost,
  getDaysUntilRenewal,
  isExpiringSoon,
} from "@/lib/validations/license";
import {
  LicenseFormModal,
  DeleteLicenseModal,
} from "@/components/licenses/license-modals";
import {
  Search,
  Plus,
  Calendar,
  ExternalLink,
  Pencil,
  Trash2,
  Users,
  Download,
  Layers,
} from "lucide-react";
import { exportRowsToCsv, CsvColumn } from "@/lib/csv-export";
import { useCurrency } from "@/providers/currency-provider";

interface LicenseTableProps {
  initialLicenses: any[];
  vendors: { id: string; name: string }[];
  departments: { id: string; name: string }[];
}

export function LicenseTable({
  initialLicenses,
  vendors,
  departments,
}: LicenseTableProps) {
  const { currency, format, convert } = useCurrency();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [licenseToEdit, setLicenseToEdit] = useState<any | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [licenseToDelete, setLicenseToDelete] = useState<any | null>(null);

  const filteredLicenses = useMemo(() => {
    return initialLicenses.filter((lic) => {
      const expiring = isExpiringSoon(lic.renewalDate);
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "EXPIRING_SOON" ? expiring : lic.status === statusFilter);

      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm ||
        lic.name.toLowerCase().includes(q) ||
        (lic.category && lic.category.toLowerCase().includes(q)) ||
        (lic.vendor?.name && lic.vendor.name.toLowerCase().includes(q)) ||
        (lic.department?.name && lic.department.name.toLowerCase().includes(q));

      return matchesStatus && matchesSearch;
    });
  }, [initialLicenses, statusFilter, searchTerm]);

  // CSV Export Column Definitions for filtered subscriptions
  const licenseCsvColumns: CsvColumn<any>[] = useMemo(
    () => [
      { header: "Subscription Name", accessor: (l) => l.name },
      { header: "Category", accessor: (l) => l.category },
      { header: "Vendor", accessor: (l) => l.vendor?.name || "Independent" },
      { header: "Department", accessor: (l) => l.department?.name || "Company-wide" },
      { header: "Billing Cycle", accessor: (l) => l.billingCycle },
      {
        header: `Cost Per Cycle (${currency})`,
        accessor: (l) => Math.round(convert(Number(l.costPerCycle)) * 100) / 100,
      },
      {
        header: `Monthly Equivalent (${currency})`,
        accessor: (l) =>
          Math.round(
            convert(calculateMonthlyCost(Number(l.costPerCycle), l.billingCycle)) * 100
          ) / 100,
      },
      { header: "Currency", accessor: () => currency },
      {
        header: "Renewal",
        accessor: (l) => {
          if (l.status === "CANCELLED") return "—";
          if (l.status === "EXPIRED") return "Overdue";
          const daysUntil = getDaysUntilRenewal(l.renewalDate);
          return daysUntil < 0 ? "Overdue" : daysUntil <= 30 ? "Due soon" : "OK";
        },
      },
      {
        header: "Renewal Date",
        accessor: (l) =>
          l.renewalDate ? new Date(l.renewalDate).toISOString().split("T")[0] : "",
      },
      { header: "Assigned Seats", accessor: (l) => l._count?.seats ?? l.seats?.length ?? 0 },
      { header: "Total Seats", accessor: (l) => l.totalSeats },
      {
        header: "Seat Utilization (%)",
        accessor: (l) => {
          const used = l._count?.seats ?? l.seats?.length ?? 0;
          return l.totalSeats > 0 ? Math.round((used / l.totalSeats) * 100) : 0;
        },
      },
      {
        header: "Renewal Date",
        accessor: (l) =>
          l.renewalDate ? new Date(l.renewalDate).toISOString().split("T")[0] : "",
      },
      { header: "License Status", accessor: (l) => l.status },
      {
        header: "Expiring Soon (< 30d)",
        accessor: (l) => (isExpiringSoon(l.renewalDate) ? "Yes" : "No"),
      },
    ],
    [currency, convert]
  );

  const handleExportCsv = () => {
    exportRowsToCsv("saas-subscriptions", filteredLicenses, licenseCsvColumns);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls: Search, Filters & Action Button */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search subscriptions, vendors, categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
        </div>

        {/* Filter Badges & Create Button */}
        <div className="flex items-center gap-3 overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-lg text-xs font-semibold">
            {["ALL", "ACTIVE", "EXPIRING_SOON"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-md transition-all ${
                  statusFilter === st
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {st === "EXPIRING_SOON" ? "Expiring Soon (< 30d)" : st}
              </button>
            ))}
          </div>

          {/* Export CSV Button for filtered subscriptions */}
          <button
            onClick={handleExportCsv}
            title="Export currently filtered subscriptions to CSV"
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-xs flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
              {filteredLicenses.length}
            </span>
          </button>

          <button
            onClick={() => {
              setLicenseToEdit(null);
              setIsFormModalOpen(true);
            }}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Subscription</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-sm min-w-[800px]">
            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">SaaS Subscription</th>
                <th className="px-5 py-3">Seat Occupancy</th>
                <th className="px-5 py-3">Monthly Equivalent</th>
                <th className="px-5 py-3">Billed Cycle</th>
                <th className="px-5 py-3 min-w-[110px]">Renewal</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLicenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto text-center space-y-2">
                      <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                        <Layers className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        No SaaS subscriptions found
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No subscriptions match your search filters. Try clearing your filters or add a new SaaS subscription.
                      </p>
                      {(searchTerm || statusFilter !== "ALL") && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchTerm("");
                            setStatusFilter("ALL");
                          }}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors"
                        >
                          <span>Clear all filters</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLicenses.map((lic) => {
                  const usedSeats = lic._count?.seats ?? lic.seats?.length ?? 0;
                  const totalSeats = lic.totalSeats;
                  const pct = Math.min(100, Math.round((usedSeats / totalSeats) * 100));

                  const monthlyCost = calculateMonthlyCost(
                    Number(lic.costPerCycle),
                    lic.billingCycle
                  );

                  const daysUntil = getDaysUntilRenewal(lic.renewalDate);

                  return (
                    <tr
                      key={lic.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Name & Vendor */}
                      <td className="px-5 py-4">
                        <Link
                          href={`/licenses/${lic.id}`}
                          className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1.5"
                        >
                          <span>{lic.name}</span>
                          <ExternalLink className="h-3 w-3 opacity-50" />
                        </Link>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>{lic.vendor?.name || "Independent"}</span>
                          <span>•</span>
                          <span>{lic.category || "General"}</span>
                        </div>
                      </td>

                      {/* Progress Bar: Used Seats / Total Seats */}
                      <td className="px-5 py-4 min-w-[200px]">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {usedSeats} / {totalSeats} seats
                            </span>
                            <span
                              className={`font-mono text-[11px] font-bold ${
                                pct >= 90
                                  ? "text-red-600"
                                  : pct >= 75
                                  ? "text-amber-600"
                                  : "text-emerald-600"
                              }`}
                            >
                              {pct}%
                            </span>
                          </div>

                          {/* Progress Bar Track */}
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-2 rounded-full transition-all ${
                                pct >= 90
                                  ? "bg-red-500"
                                  : pct >= 75
                                  ? "bg-amber-500"
                                  : "bg-blue-600"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <div className="text-[10px] text-slate-400">
                            {totalSeats - usedSeats} unassigned seat(s) available
                          </div>
                        </div>
                      </td>

                      {/* Monthly-Equivalent Cost */}
                      <td className="px-5 py-4">
                        <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                          {format(monthlyCost)}
                          <span className="text-[11px] text-slate-400 font-normal"> / mo</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Amortized spend
                        </div>
                      </td>

                      {/* Billed Cycle */}
                      <td className="px-5 py-4">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {format(Number(lic.costPerCycle))}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {formatEnumLabel(lic.billingCycle)}
                        </div>
                      </td>

                      {/* Computed Renewal Badge (Overdue, Due soon, OK computed dynamically from renewalDate; CANCELLED excluded) */}
                      <td className="px-5 py-4 min-w-[110px]">
                        <div className="space-y-1">
                          {lic.status === "CANCELLED" ? (
                            <span className="text-slate-400 text-xs font-medium">—</span>
                          ) : lic.status === "EXPIRED" || daysUntil < 0 ? (
                            <Badge variant="destructive" className="font-bold">
                              Overdue
                            </Badge>
                          ) : daysUntil <= 30 ? (
                            <Badge variant="warning" className="font-bold">
                              Due Soon
                            </Badge>
                          ) : (
                            <Badge variant="success" className="font-bold">
                              OK
                            </Badge>
                          )}
                          {lic.status !== "CANCELLED" && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                              <Calendar className="h-3 w-3 opacity-60" />
                              <span>{new Date(lic.renewalDate).toLocaleDateString()}</span>
                              {lic.status !== "EXPIRED" && daysUntil >= 0 && daysUntil <= 30 && (
                                <span className="text-amber-600 dark:text-amber-400 font-semibold font-mono">
                                  ({daysUntil}d)
                                </span>
                              )}
                              {(lic.status === "EXPIRED" || daysUntil < 0) && (
                                <span className="text-rose-600 dark:text-rose-400 font-semibold font-mono">
                                  ({Math.abs(daysUntil)}d ago)
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/licenses/${lic.id}`}
                            title="Manage Seats & Details"
                            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
                          >
                            <Users className="h-4 w-4" />
                          </Link>

                          <button
                            title="Edit License"
                            onClick={() => {
                              setLicenseToEdit(lic);
                              setIsFormModalOpen(true);
                            }}
                            className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          <button
                            title="Delete License"
                            onClick={() => {
                              setLicenseToDelete(lic);
                              setIsDeleteModalOpen(true);
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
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

      {/* Modals */}
      <LicenseFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        licenseToEdit={licenseToEdit}
        vendors={vendors}
        departments={departments}
      />

      <DeleteLicenseModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        license={licenseToDelete}
      />
    </div>
  );
}
