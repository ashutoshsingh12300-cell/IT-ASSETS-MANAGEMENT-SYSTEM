"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { MaintenanceStatus, MaintenanceType } from "@prisma/client";
import { useCurrency } from "@/providers/currency-provider";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import {
  LogMaintenanceModal,
  UpdateTicketStatusModal,
} from "@/components/maintenance/maintenance-modals";
import {
  Wrench,
  Search,
  Filter,
  ArrowUpDown,
  Plus,
  ExternalLink,
  Clock,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface MaintenanceTicket {
  id: string;
  title: string;
  description: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  cost: any | null;
  startDate: string | Date;
  completionDate?: string | Date | null;
  asset: {
    id: string;
    assetTag: string;
    model: string;
    serialNumber: string;
    status: string;
    assignedTo?: { name: string; email: string } | null;
  };
  reportedBy?: { id: string; name: string; email: string } | null;
  performedBy?: { id: string; name: string; email: string } | null;
}

interface MaintenanceTableProps {
  initialTickets: MaintenanceTicket[];
  assets: { id: string; assetTag: string; model: string }[];
  itUsers: { id: string; name: string; email: string }[];
}

export function MaintenanceTable({
  initialTickets,
  assets,
  itUsers,
}: MaintenanceTableProps) {
  const { format } = useCurrency();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [sortField, setSortField] = useState<"startDate" | "cost" | "status" | "asset">("startDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals state
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [selectedTicketForUpdate, setSelectedTicketForUpdate] = useState<MaintenanceTicket | null>(null);

  const handleSort = (field: "startDate" | "cost" | "status" | "asset") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  // Filtered and Sorted Tickets
  const filteredTickets = useMemo(() => {
    return initialTickets.filter((ticket) => {
      // Status filter
      if (statusFilter !== "ALL" && ticket.status !== statusFilter) {
        return false;
      }
      // Type filter
      if (typeFilter !== "ALL" && ticket.type !== typeFilter) {
        return false;
      }
      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesTag = ticket.asset?.assetTag.toLowerCase().includes(q);
        const matchesModel = ticket.asset?.model.toLowerCase().includes(q);
        const matchesTitle = ticket.title.toLowerCase().includes(q);
        const matchesDesc = ticket.description.toLowerCase().includes(q);
        const matchesTech = ticket.performedBy?.name.toLowerCase().includes(q) || false;
        const matchesReporter = ticket.reportedBy?.name.toLowerCase().includes(q) || false;

        return matchesTag || matchesModel || matchesTitle || matchesDesc || matchesTech || matchesReporter;
      }
      return true;
    });
  }, [initialTickets, statusFilter, typeFilter, searchTerm]);

  const sortedTickets = useMemo(() => {
    return [...filteredTickets].sort((a, b) => {
      let comparison = 0;
      if (sortField === "startDate") {
        comparison = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
      } else if (sortField === "cost") {
        const costA = a.cost ? Number(a.cost) : 0;
        const costB = b.cost ? Number(b.cost) : 0;
        comparison = costA - costB;
      } else if (sortField === "status") {
        comparison = a.status.localeCompare(b.status);
      } else if (sortField === "asset") {
        comparison = a.asset.assetTag.localeCompare(b.asset.assetTag);
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [filteredTickets, sortField, sortDirection]);

  // Pagination slice
  const totalPages = Math.ceil(sortedTickets.length / pageSize) || 1;
  const paginatedTickets = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedTickets.slice(startIndex, startIndex + pageSize);
  }, [sortedTickets, currentPage, pageSize]);

  const getStatusBadge = (status: MaintenanceStatus) => {
    switch (status) {
      case MaintenanceStatus.SCHEDULED:
        return (
          <Badge variant="warning">
            {formatEnumLabel(status)}
          </Badge>
        );
      case MaintenanceStatus.IN_PROGRESS:
        return (
          <Badge variant="info">
            {formatEnumLabel(status)}
          </Badge>
        );
      case MaintenanceStatus.COMPLETED:
        return (
          <Badge variant="success">
            {formatEnumLabel(status)}
          </Badge>
        );
      case MaintenanceStatus.CANCELLED:
        return (
          <Badge variant="outline">
            {formatEnumLabel(status)}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            {formatEnumLabel(status)}
          </Badge>
        );
    }
  };

  const getTypeBadge = (type: MaintenanceType) => {
    switch (type) {
      case MaintenanceType.REPAIR:
        return <span className="font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">{formatEnumLabel(type)}</span>;
      case MaintenanceType.PREVENTATIVE:
        return <span className="font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">{formatEnumLabel(type)}</span>;
      case MaintenanceType.UPGRADE:
        return <span className="font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">{formatEnumLabel(type)}</span>;
      case MaintenanceType.INSPECTION:
        return <span className="font-semibold text-purple-600 dark:text-purple-400 whitespace-nowrap">{formatEnumLabel(type)}</span>;
      default:
        return <span className="font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap">{formatEnumLabel(type)}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls: Search, Filters & Action Button */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by asset tag, model, problem, technician..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
          />
        </div>

        {/* Filters and Log Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs bg-transparent text-slate-700 dark:text-slate-300 font-medium focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value={MaintenanceStatus.SCHEDULED}>SCHEDULED</option>
              <option value={MaintenanceStatus.IN_PROGRESS}>IN PROGRESS</option>
              <option value={MaintenanceStatus.COMPLETED}>COMPLETED</option>
              <option value={MaintenanceStatus.CANCELLED}>CANCELLED</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs bg-transparent text-slate-700 dark:text-slate-300 font-medium focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value={MaintenanceType.REPAIR}>REPAIR</option>
              <option value={MaintenanceType.PREVENTATIVE}>PREVENTATIVE</option>
              <option value={MaintenanceType.UPGRADE}>UPGRADE</option>
              <option value={MaintenanceType.INSPECTION}>INSPECTION</option>
            </select>
          </div>

          {/* Log Maintenance Button */}
          <button
            onClick={() => setIsLogModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Log Maintenance</span>
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden w-full">
        {/* Mobile Stacked Cards View (below 768px / < md) */}
        <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {paginatedTickets.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-400">
              <div className="flex flex-col items-center justify-center space-y-2">
                <Wrench className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="font-medium text-sm text-slate-700 dark:text-slate-300">No maintenance tickets found</p>
                <p className="text-xs text-slate-400 max-w-sm">
                  No service logs match your search filters. Click &quot;Log Maintenance&quot; to create a new ticket.
                </p>
              </div>
            </div>
          ) : (
            paginatedTickets.map((ticket) => (
              <div key={ticket.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/assets/${ticket.asset.assetTag}`}
                      className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900 hover:underline inline-flex items-center gap-1"
                      title={ticket.asset.model}
                    >
                      <span>{ticket.asset.assetTag}</span>
                      <ExternalLink className="h-3 w-3 opacity-50" />
                    </Link>
                    <span className="text-xs text-slate-500 truncate max-w-[120px]" title={ticket.asset.model}>
                      {ticket.asset.model}
                    </span>
                  </div>
                  <div>{getStatusBadge(ticket.status)}</div>
                </div>

                <div>
                  <div className="font-semibold text-slate-900 dark:text-white text-sm line-clamp-2" title={ticket.title}>
                    {ticket.title}
                  </div>
                  <div className="text-xs flex items-center gap-2 text-slate-500 mt-1">
                    <span>Type: {getTypeBadge(ticket.type)}</span>
                    <span>•</span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {ticket.cost !== null && ticket.cost !== undefined ? format(Number(ticket.cost)) : "No cost"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 dark:border-slate-800/60">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Timeline</span>
                    <span className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                      {new Date(ticket.startDate).toLocaleDateString()}
                      {ticket.completionDate && ` → ${new Date(ticket.completionDate).toLocaleDateString()}`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Staff</span>
                    <span className="text-slate-700 dark:text-slate-300 truncate block" title={ticket.performedBy?.name || "Unassigned"}>
                      {ticket.performedBy?.name || "Unassigned tech"}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex justify-end border-t border-slate-100 dark:border-slate-800/60">
                  <button
                    onClick={() => setSelectedTicketForUpdate(ticket)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <Wrench className="h-3 w-3" />
                    <span>Update Status</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop & Tablet Table View (768px and above / >= md) */}
        <div className="hidden md:block w-full overflow-x-auto lg:overflow-x-visible">
          <table className="w-full table-fixed text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th
                  onClick={() => handleSort("asset")}
                  className="w-[20%] lg:w-[18%] px-3 py-2.5 cursor-pointer hover:text-slate-900 dark:hover:text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Hardware Asset</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="w-[24%] lg:w-[24%] px-3 py-2.5">Title &amp; Type</th>
                <th
                  onClick={() => handleSort("status")}
                  className="w-[14%] lg:w-[12%] px-3 py-2.5 cursor-pointer hover:text-slate-900 dark:hover:text-white min-w-[110px]"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Status</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("cost")}
                  className="hidden lg:table-cell lg:w-[12%] px-3 py-2.5 cursor-pointer hover:text-slate-900 dark:hover:text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Maintenance Cost</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("startDate")}
                  className="w-[16%] lg:w-[14%] px-3 py-2.5 cursor-pointer hover:text-slate-900 dark:hover:text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Timeline</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="w-[14%] lg:w-[12%] px-3 py-2.5">Technician / Reporter</th>
                <th className="w-[12%] lg:w-[8%] px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedTickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Wrench className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                      <p className="font-medium text-sm text-slate-700 dark:text-slate-300">No maintenance tickets found</p>
                      <p className="text-xs text-slate-400 max-w-sm">
                        No service logs match your search filters. Click &quot;Log Maintenance&quot; to create a new ticket.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Asset Tag Link */}
                    <td className="w-[20%] lg:w-[18%] px-3 py-2.5">
                      <Link
                        href={`/assets/${ticket.asset.assetTag}`}
                        className="group flex flex-col font-mono min-w-0"
                      >
                        <span className="font-bold text-blue-600 dark:text-blue-400 group-hover:underline flex items-center gap-1 truncate" title={ticket.asset.assetTag}>
                          <span>{ticket.asset.assetTag}</span>
                          <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                        </span>
                        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-sans font-medium truncate" title={ticket.asset.model}>
                          {ticket.asset.model}
                        </span>
                      </Link>
                    </td>

                    {/* Title & Type: Title allowed 2 lines instead of cutting with '...' */}
                    <td className="w-[24%] lg:w-[24%] px-3 py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-white line-clamp-2 break-words text-xs" title={ticket.title}>
                        {ticket.title}
                      </div>
                      <div className="text-[11px] flex items-center gap-1 text-slate-500 mt-0.5">
                        <span>Type:</span>
                        {getTypeBadge(ticket.type)}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="w-[14%] lg:w-[12%] px-3 py-2.5 min-w-[110px] whitespace-nowrap">
                      {getStatusBadge(ticket.status)}
                    </td>

                    {/* Cost (respects active currency, hidden on tablet) */}
                    <td className="hidden lg:table-cell lg:w-[12%] px-3 py-2.5">
                      {ticket.cost !== null && ticket.cost !== undefined ? (
                        <span className="font-bold font-mono text-slate-900 dark:text-white truncate block" title={format(Number(ticket.cost))}>
                          {format(Number(ticket.cost))}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">No cost</span>
                      )}
                    </td>

                    {/* Timeline */}
                    <td className="w-[16%] lg:w-[14%] px-3 py-2.5 text-slate-600 dark:text-slate-400 text-[11px] space-y-0.5">
                      <div className="flex items-center gap-1 truncate" title={`Started: ${new Date(ticket.startDate).toLocaleDateString()}`}>
                        <Clock className="h-3 w-3 text-slate-400 shrink-0" />
                        <span className="truncate">Started: {new Date(ticket.startDate).toLocaleDateString()}</span>
                      </div>
                      {ticket.completionDate && (
                        <div className="text-emerald-600 dark:text-emerald-400 truncate" title={`Completed: ${new Date(ticket.completionDate).toLocaleDateString()}`}>
                          Done: {new Date(ticket.completionDate).toLocaleDateString()}
                        </div>
                      )}
                    </td>

                    {/* Technician / Reporter: Tech on 1st line, reporter muted beneath */}
                    <td className="w-[14%] lg:w-[12%] px-3 py-2.5 text-[11px] min-w-0">
                      {ticket.performedBy ? (
                        <div className="flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200 min-w-0">
                          <User className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate" title={ticket.performedBy.name}>
                            {ticket.performedBy.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned tech</span>
                      )}
                      {ticket.reportedBy && (
                        <div
                          className="text-slate-400 text-[10px] truncate mt-0.5 pl-4"
                          title={`Reported by: ${ticket.reportedBy.name}`}
                        >
                          by {ticket.reportedBy.name}
                        </div>
                      )}
                    </td>

                    {/* Action */}
                    <td className="w-[12%] lg:w-[8%] px-3 py-2.5 text-right">
                      <button
                        onClick={() => setSelectedTicketForUpdate(ticket)}
                        title="Update Status"
                        className="p-1 sm:px-2.5 sm:py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold transition-colors inline-flex items-center gap-1 shadow-xs"
                      >
                        <Wrench className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <span className="hidden sm:inline">Update</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="px-3 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="whitespace-nowrap">
              Showing {sortedTickets.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
              {Math.min(currentPage * pageSize, sortedTickets.length)} of {sortedTickets.length} tickets
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <LogMaintenanceModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        assets={assets}
        itUsers={itUsers}
      />

      <UpdateTicketStatusModal
        isOpen={!!selectedTicketForUpdate}
        onClose={() => setSelectedTicketForUpdate(null)}
        ticket={selectedTicketForUpdate}
      />
    </div>
  );
}
