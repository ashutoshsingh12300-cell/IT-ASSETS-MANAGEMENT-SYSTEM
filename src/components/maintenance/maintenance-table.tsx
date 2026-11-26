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
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs min-w-[850px]">
            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th
                  onClick={() => handleSort("asset")}
                  className="px-6 py-4 cursor-pointer hover:text-slate-900 dark:hover:text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Hardware Asset</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="px-6 py-4">Title &amp; Type</th>
                <th
                  onClick={() => handleSort("status")}
                  className="px-6 py-4 cursor-pointer hover:text-slate-900 dark:hover:text-white min-w-[110px]"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Status</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("cost")}
                  className="px-6 py-4 cursor-pointer hover:text-slate-900 dark:hover:text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Maintenance Cost</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("startDate")}
                  className="px-6 py-4 cursor-pointer hover:text-slate-900 dark:hover:text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Timeline</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="px-6 py-4">Technician / Reporter</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedTickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Wrench className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                      <p className="font-medium">No maintenance tickets found</p>
                      <p className="text-[11px] text-slate-400 max-w-sm">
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
                    <td className="px-6 py-4">
                      <Link
                        href={`/assets/${ticket.asset.assetTag}`}
                        className="group flex flex-col font-mono"
                      >
                        <span className="font-bold text-blue-600 dark:text-blue-400 group-hover:underline flex items-center gap-1">
                          {ticket.asset.assetTag}
                          <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </span>
                        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-sans font-medium line-clamp-1">
                          {ticket.asset.model}
                        </span>
                      </Link>
                    </td>

                    {/* Title & Type */}
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                        {ticket.title}
                      </div>
                      <div className="text-[11px] flex items-center gap-1 text-slate-500 mt-0.5">
                        <span>Type:</span>
                        {getTypeBadge(ticket.type)}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4 min-w-[110px]">{getStatusBadge(ticket.status)}</td>

                    {/* Cost (respects active currency) */}
                    <td className="px-6 py-4">
                      {ticket.cost !== null && ticket.cost !== undefined ? (
                        <span className="font-bold font-mono text-slate-900 dark:text-white">
                          {format(Number(ticket.cost))}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">No cost</span>
                      )}
                    </td>

                    {/* Timeline */}
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400 text-[11px] space-y-0.5">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span>Started: {new Date(ticket.startDate).toLocaleDateString()}</span>
                      </div>
                      {ticket.completionDate && (
                        <div className="text-emerald-600 dark:text-emerald-400">
                          Completed: {new Date(ticket.completionDate).toLocaleDateString()}
                        </div>
                      )}
                    </td>

                    {/* Technician / Reporter */}
                    <td className="px-6 py-4 text-[11px] max-w-[200px]">
                      {ticket.performedBy ? (
                        <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200 min-w-0">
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
                          className="text-slate-400 text-[10px] truncate mt-0.5"
                          title={`Reported by: ${ticket.reportedBy.name}`}
                        >
                          Reported by: {ticket.reportedBy.name}
                        </div>
                      )}
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedTicketForUpdate(ticket)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold transition-colors inline-flex items-center gap-1"
                      >
                        <Wrench className="h-3 w-3" />
                        <span>Update Status</span>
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
          <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing {sortedTickets.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
              {Math.min(currentPage * pageSize, sortedTickets.length)} of {sortedTickets.length} tickets
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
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
