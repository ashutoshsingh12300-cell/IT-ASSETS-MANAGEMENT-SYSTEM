"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AuditAction } from "@prisma/client";
import { exportFilteredAuditLogs, ExportedAuditRow } from "@/actions/audit";
import { exportRowsToCsv, CsvColumn } from "@/lib/csv-export";
import { formatEnumLabel } from "@/lib/utils";
import {
  ShieldAlert,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RotateCcw,
  Clock,
  AlertCircle,
} from "lucide-react";

export interface SerializedAuditLogRow {
  id: string;
  createdAt: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  summary: string;
  actor: {
    id?: string;
    name: string | null;
    email: string | null;
    role?: string;
  } | null;
  target: {
    exists: boolean;
    url?: string | null;
    label: string;
    badge?: string;
  };
}

interface AuditTableProps {
  logs: SerializedAuditLogRow[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
  actors: { id: string; name: string; email: string }[];
  currentFilters: {
    action: string;
    entityType: string;
    actorId: string;
    startDate: string;
    endDate: string;
    search: string;
  };
}

const ACTION_COLORS: Record<string, string> = {
  CREATE: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  UPDATE: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800",
  DELETE: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800",
  ASSIGN: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800",
  RETURN: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
  STATUS_CHANGE: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800",
  MAINTENANCE: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-800",
  LOGIN: "bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-800",
};

export function AuditTable({
  logs,
  totalCount,
  currentPage,
  pageSize,
  totalPages,
  actors,
  currentFilters,
}: AuditTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local filter states
  const [actionFilter, setActionFilter] = useState(currentFilters.action);
  const [entityTypeFilter, setEntityTypeFilter] = useState(currentFilters.entityType);
  const [actorFilter, setActorFilter] = useState(currentFilters.actorId);
  const [startDate, setStartDate] = useState(currentFilters.startDate);
  const [endDate, setEndDate] = useState(currentFilters.endDate);
  const [searchTerm, setSearchTerm] = useState(currentFilters.search);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Push new query params
  const applyFilters = (overrides?: Partial<typeof currentFilters & { page?: number }>) => {
    const params = new URLSearchParams(searchParams.toString());

    const nextAction = overrides?.action !== undefined ? overrides.action : actionFilter;
    const nextEntityType = overrides?.entityType !== undefined ? overrides.entityType : entityTypeFilter;
    const nextActor = overrides?.actorId !== undefined ? overrides.actorId : actorFilter;
    const nextStart = overrides?.startDate !== undefined ? overrides.startDate : startDate;
    const nextEnd = overrides?.endDate !== undefined ? overrides.endDate : endDate;
    const nextSearch = overrides?.search !== undefined ? overrides.search : searchTerm;
    const nextPage = overrides?.page !== undefined ? overrides.page : 1;

    if (nextAction && nextAction !== "ALL") params.set("action", nextAction);
    else params.delete("action");

    if (nextEntityType && nextEntityType !== "ALL") params.set("entityType", nextEntityType);
    else params.delete("entityType");

    if (nextActor && nextActor !== "ALL") params.set("actorId", nextActor);
    else params.delete("actorId");

    if (nextStart) params.set("startDate", nextStart);
    else params.delete("startDate");

    if (nextEnd) params.set("endDate", nextEnd);
    else params.delete("endDate");

    if (nextSearch && nextSearch.trim()) params.set("search", nextSearch.trim());
    else params.delete("search");

    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleResetFilters = () => {
    setActionFilter("ALL");
    setEntityTypeFilter("ALL");
    setActorFilter("ALL");
    setStartDate("");
    setEndDate("");
    setSearchTerm("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters({ page: 1 });
  };

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      setExportError(null);

      const res = await exportFilteredAuditLogs({
        action: actionFilter,
        entityType: entityTypeFilter,
        actorId: actorFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: searchTerm || undefined,
      });

      if (!res.success || !res.data) {
        setExportError(res.error || "Failed to export audit logs");
        return;
      }

      const csvColumns: CsvColumn<ExportedAuditRow>[] = [
        { header: "Timestamp", accessor: (r) => r.timestamp },
        { header: "Actor Name", accessor: (r) => r.actorName },
        { header: "Actor Email", accessor: (r) => r.actorEmail },
        { header: "Action", accessor: (r) => r.action },
        { header: "Entity Type", accessor: (r) => r.entityType },
        { header: "Entity ID", accessor: (r) => r.entityId },
        { header: "Target Entity", accessor: (r) => r.targetName },
        { header: "Readable Summary", accessor: (r) => r.summary },
      ];

      exportRowsToCsv("system-audit-logs", res.data, csvColumns);
    } catch (err: any) {
      setExportError(err?.message || "Failed to trigger CSV export");
    } finally {
      setIsExporting(false);
    }
  };

  const hasActiveFilters =
    actionFilter !== "ALL" ||
    entityTypeFilter !== "ALL" ||
    actorFilter !== "ALL" ||
    startDate !== "" ||
    endDate !== "" ||
    searchTerm !== "";

  const startIdx = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIdx = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="space-y-6">
      {/* Top Controls & Filter Panel */}
      <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by summary, actor, or entity..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-20 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              Search
            </button>
          </form>

          {/* Action buttons */}
          <div className="flex items-center gap-3 self-end lg:self-center">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={isExporting || totalCount === 0}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 transition-colors inline-flex items-center gap-2 shadow-sm"
              title="Export filtered audit logs to CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? "Exporting..." : `Export CSV (${totalCount})`}</span>
            </button>
          </div>
        </div>

        {/* Filter Selects Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          {/* Action filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Action
            </label>
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                applyFilters({ action: e.target.value, page: 1 });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Actions</option>
              {Object.values(AuditAction).map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>

          {/* Entity Type filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Entity Type
            </label>
            <select
              value={entityTypeFilter}
              onChange={(e) => {
                setEntityTypeFilter(e.target.value);
                applyFilters({ entityType: e.target.value, page: 1 });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Entity Types</option>
              <option value="HardwareAsset">Hardware Asset</option>
              <option value="SaaSLicense">SaaS License</option>
              <option value="LicenseSeat">License Seat</option>
              <option value="User">User</option>
              <option value="Department">Department</option>
              <option value="Vendor">Vendor</option>
              <option value="MaintenanceLog">Maintenance Ticket</option>
            </select>
          </div>

          {/* Actor filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Actor
            </label>
            <select
              value={actorFilter}
              onChange={(e) => {
                setActorFilter(e.target.value);
                applyFilters({ actorId: e.target.value, page: 1 });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Actors</option>
              {actors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.email})
                </option>
              ))}
            </select>
          </div>

          {/* Date range filters */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Date Range
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  applyFilters({ startDate: e.target.value, page: 1 });
                }}
                className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="From"
                title="Start Date"
              />
              <span className="text-slate-400">&ndash;</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  applyFilters({ endDate: e.target.value, page: 1 });
                }}
                className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="To"
                title="End Date"
              />
            </div>
          </div>
        </div>

        {exportError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{exportError}</span>
          </div>
        )}
      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden w-full">
        {/* Mobile Stacked Cards View (below 768px / < md) */}
        <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {logs.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-400">
              <ShieldAlert className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No audit log records found
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {hasActiveFilters
                  ? "No activity logs match the selected filter criteria."
                  : "The audit trail is currently empty."}
              </p>
            </div>
          ) : (
            logs.map((log) => {
              const actionStyle =
                ACTION_COLORS[log.action] || "bg-slate-100 dark:bg-slate-800 text-slate-700 border-slate-200";

              return (
                <div key={log.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                      <Clock className="h-3 w-3 text-slate-400 shrink-0" />
                      <span>{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border uppercase tracking-wider ${actionStyle}`}
                    >
                      {formatEnumLabel(log.action)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Actor</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate block" title={log.actor?.name || "System"}>
                        {log.actor?.name || "System"}
                      </span>
                    </div>

                    <div className="text-right min-w-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Target ({formatEnumLabel(log.entityType)})</span>
                      {log.target.exists && log.target.url ? (
                        <Link
                          href={log.target.url}
                          className="font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 truncate"
                        >
                          <span className="truncate">{log.target.label}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </Link>
                      ) : (
                        <span className="text-slate-500 truncate block">{log.target.label}</span>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-slate-800 dark:text-slate-200 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Summary</span>
                    <p className="leading-relaxed">{log.summary}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop & Tablet Table View (768px and above / >= md) */}
        <div className="hidden md:block w-full overflow-x-auto lg:overflow-x-visible">
          <table className="w-full table-fixed text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="w-[16%] lg:w-[14%] px-3 py-2.5 whitespace-nowrap">Time</th>
                <th className="w-[18%] lg:w-[15%] px-3 py-2.5 whitespace-nowrap">Actor</th>
                <th className="w-[13%] lg:w-[11%] px-3 py-2.5 whitespace-nowrap min-w-[110px]">Action</th>
                <th className="hidden lg:table-cell lg:w-[12%] px-3 py-2.5 whitespace-nowrap">Entity Type</th>
                <th className="w-[19%] lg:w-[16%] px-3 py-2.5 whitespace-nowrap">Target Entity</th>
                <th className="w-[34%] lg:w-[32%] px-3 py-2.5">Readable Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-slate-400">
                    <ShieldAlert className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      No audit log records found
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {hasActiveFilters
                        ? "No activity logs match the selected filter criteria."
                        : "The audit trail is currently empty."}
                    </p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const actionStyle =
                    ACTION_COLORS[log.action] || "bg-slate-100 dark:bg-slate-800 text-slate-700 border-slate-200";

                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Time */}
                      <td className="w-[16%] lg:w-[14%] px-3 py-2.5 text-slate-500">
                        <div className="flex items-center gap-1 font-mono text-[11px] truncate" title={new Date(log.createdAt).toLocaleString()}>
                          <Clock className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate">{new Date(log.createdAt).toLocaleString()}</span>
                        </div>
                      </td>

                      {/* Actor */}
                      <td className="w-[18%] lg:w-[15%] px-3 py-2.5 min-w-0">
                        {log.actor ? (
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white truncate" title={log.actor.name || undefined}>
                              {log.actor.name}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate" title={log.actor.email || undefined}>
                              {log.actor.email}
                            </div>
                          </div>
                        ) : (
                          <span className="font-medium text-slate-400 italic">System</span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="w-[13%] lg:w-[11%] px-3 py-2.5 min-w-[110px] whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold leading-5 border uppercase tracking-wider ${actionStyle}`}
                        >
                          {formatEnumLabel(log.action)}
                        </span>
                      </td>

                      {/* Entity Type (hidden on tablet) */}
                      <td className="hidden lg:table-cell lg:w-[12%] px-3 py-2.5 truncate">
                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate block" title={formatEnumLabel(log.entityType)}>
                          {formatEnumLabel(log.entityType)}
                        </span>
                      </td>

                      {/* Target Entity Link */}
                      <td className="w-[19%] lg:w-[16%] px-3 py-2.5 min-w-0">
                        {log.target.exists && log.target.url ? (
                          <Link
                            href={log.target.url}
                            className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline inline-flex items-center gap-1 truncate max-w-full"
                            title={log.target.label}
                          >
                            <span className="truncate">{log.target.label}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </Link>
                        ) : (
                          <div className="inline-flex items-center gap-1 text-slate-400 truncate max-w-full" title={log.target.label}>
                            <span className="truncate">{log.target.label}</span>
                            {log.target.badge && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 shrink-0">
                                {log.target.badge}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Readable Summary */}
                      <td className="w-[34%] lg:w-[32%] px-3 py-2.5 text-slate-800 dark:text-slate-200 leading-relaxed font-normal min-w-0">
                        <div className="truncate" title={log.summary}>
                          {log.summary}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Server-Side Pagination Bar */}
        <div className="px-3 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="whitespace-nowrap">
            Showing <span className="font-semibold text-slate-900 dark:text-white">{startIdx}</span> to{" "}
            <span className="font-semibold text-slate-900 dark:text-white">{endIdx}</span> of{" "}
            <span className="font-semibold text-slate-900 dark:text-white">{totalCount}</span> log entries
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => applyFilters({ page: currentPage - 1 })}
              disabled={currentPage <= 1 || isPending}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors inline-flex items-center gap-1"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            <span className="px-3 py-1 font-semibold text-slate-700 dark:text-slate-300">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => applyFilters({ page: currentPage + 1 })}
              disabled={currentPage >= totalPages || isPending}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors inline-flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
