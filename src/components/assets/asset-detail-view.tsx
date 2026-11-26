"use client";

import { useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import { AssetStatus } from "@prisma/client";
import {
  AssetFormModal,
  AssignAssetModal,
  ReturnAssetModal,
  StatusChangeModal,
  DeleteAssetModal,
} from "@/components/assets/asset-modals";
import {
  LogMaintenanceModal,
  ReportIssueModal,
  UpdateTicketStatusModal,
} from "@/components/maintenance/maintenance-modals";
import { useCurrency } from "@/providers/currency-provider";
import {
  ArrowLeft,
  Laptop,
  QrCode,
  Printer,
  Copy,
  Check,
  UserCheck,
  UserPlus,
  RotateCcw,
  SlidersHorizontal,
  Pencil,
  Trash2,
  Calendar,
  Building2,
  ShieldAlert,
  Wrench,
  Clock,
  HardDrive,
  DollarSign,
  Tag,
  History,
} from "lucide-react";

interface AssetDetailViewProps {
  asset: any;
  isAdminOrManager: boolean;
  currentUserId?: string;
  users: { id: string; name: string; email: string; departmentName?: string }[];
  vendors: { id: string; name: string }[];
  departments: { id: string; name: string }[];
  itUsers?: { id: string; name: string; email: string }[];
  recentAuditLogs?: any[];
}

export function AssetDetailView({
  asset,
  isAdminOrManager,
  currentUserId,
  users,
  vendors,
  departments,
  itUsers = [],
  recentAuditLogs = [],
}: AssetDetailViewProps) {
  const { format } = useCurrency();
  const [copied, setCopied] = useState(false);

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isLogMaintenanceOpen, setIsLogMaintenanceOpen] = useState(false);
  const [isReportIssueOpen, setIsReportIssueOpen] = useState(false);
  const [ticketForUpdate, setTicketForUpdate] = useState<any | null>(null);

  const totalMaintenanceCost = (asset.maintenanceLogs || []).reduce(
    (acc: number, log: any) => acc + (Number(log.cost) || 0),
    0
  );

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const assetUrl = `${origin}/assets/${asset.assetTag}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(assetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadge = (status: AssetStatus) => {
    switch (status) {
      case AssetStatus.ASSIGNED:
        return <Badge variant="success">{formatEnumLabel(status)}</Badge>;
      case AssetStatus.IN_STORAGE:
        return <Badge variant="info">{formatEnumLabel(status)}</Badge>;
      case AssetStatus.IN_MAINTENANCE:
        return <Badge variant="warning">{formatEnumLabel(status)}</Badge>;
      case AssetStatus.RETIRED:
        return <Badge variant="destructive">{formatEnumLabel(status)}</Badge>;
      default:
        return <Badge variant="outline">{formatEnumLabel(status)}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar with Back Link & Role Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/assets"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Hardware Assets</span>
        </Link>

        {isAdminOrManager && (
          <div className="flex flex-wrap items-center gap-2">
            {asset.status !== AssetStatus.ASSIGNED ? (
              <button
                onClick={() => setIsAssignModalOpen(true)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Assign to Staff</span>
              </button>
            ) : (
              <button
                onClick={() => setIsReturnModalOpen(true)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Return to Storage</span>
              </button>
            )}

            <button
              onClick={() => setIsLogMaintenanceOpen(true)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Log Maintenance</span>
            </button>

            <button
              onClick={() => setIsStatusModalOpen(true)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Change Status</span>
            </button>

            <button
              onClick={() => setIsFormModalOpen(true)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Asset</span>
            </button>

            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              title="Delete Asset"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}

        {!isAdminOrManager && asset.assignedToId === currentUserId && (
          <div>
            <button
              onClick={() => setIsReportIssueOpen(true)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Report Hardware Issue</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Grid: Info Cards (Left) & QR Code Tag (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Specifications, Custody, Maintenance & Audit */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header Overview Card */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                  <Laptop className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                      {asset.assetTag}
                    </span>
                    {getStatusBadge(asset.status)}
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0">
                      {formatEnumLabel(asset.type)}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {asset.model}
                  </h1>
                </div>
              </div>
            </div>

            {/* Quick Specs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="space-y-0.5">
                <span className="text-slate-400">Serial Number</span>
                <p className="font-mono font-semibold text-slate-800 dark:text-slate-200">{asset.serialNumber}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-slate-400">Physical Location</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">{asset.location || "HQ IT Storage"}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-slate-400">Assigned Department</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">{asset.department?.name || "Corporate Fleet"}</p>
              </div>
            </div>

            {asset.notes && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-slate-800">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Notes: </span>
                {asset.notes}
              </div>
            )}
          </div>

          {/* Custody / Assignee Card */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              Current Custody &amp; Deployment
            </h2>

            {asset.assignedTo ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-xl gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-base font-bold text-slate-900 dark:text-white">
                      {asset.assignedTo.name}
                    </p>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                      Active Custodian
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {asset.assignedTo.email} • {asset.assignedTo.jobTitle || "Team Member"}
                  </p>
                </div>

                <div className="text-right text-xs text-slate-500">
                  <span>Assigned On:</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {asset.assignedDate ? new Date(asset.assignedDate).toLocaleDateString() : "Active"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500 flex items-center justify-between">
                <span>This asset is currently in storage and ready for deployment to an employee.</span>
                {isAdminOrManager && (
                  <button
                    onClick={() => setIsAssignModalOpen(true)}
                    className="px-3 py-1 font-semibold text-xs text-blue-600 hover:underline"
                  >
                    Assign Now &rarr;
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Financials & Procurement */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-purple-600" />
              Procurement &amp; Warranty
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-slate-400">Purchase Cost</span>
                <p className="text-base font-bold text-slate-900 dark:text-white font-mono">
                  {format(Number(asset.purchaseCost))}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-slate-400">Total Maintenance</span>
                <p className="text-base font-bold text-amber-600 dark:text-amber-400 font-mono">
                  {format(totalMaintenanceCost)}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-slate-400">Vendor</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {asset.vendor?.name || "Corporate Procurement"}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-slate-400">Purchase Date</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {new Date(asset.purchaseDate).toLocaleDateString()}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-slate-400">Warranty Expiration</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {asset.warrantyExpires ? new Date(asset.warrantyExpires).toLocaleDateString() : "Not recorded"}
                </p>
              </div>
            </div>
          </div>

          {/* Maintenance History */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <Wrench className="h-4 w-4 text-amber-500" />
                Maintenance &amp; Diagnostics History ({asset.maintenanceLogs?.length || 0})
              </h2>

              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500">
                  Total Spent: <strong className="font-mono text-slate-900 dark:text-white">{format(totalMaintenanceCost)}</strong>
                </span>

                {isAdminOrManager ? (
                  <button
                    onClick={() => setIsLogMaintenanceOpen(true)}
                    className="px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
                  >
                    + Log Maintenance
                  </button>
                ) : asset.assignedToId === currentUserId ? (
                  <button
                    onClick={() => setIsReportIssueOpen(true)}
                    className="px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
                  >
                    + Report Issue
                  </button>
                ) : null}
              </div>
            </div>

            {asset.maintenanceLogs && asset.maintenanceLogs.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {asset.maintenanceLogs.map((log: any) => (
                  <div key={log.id} className="py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{log.title}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            log.status === "SCHEDULED"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800"
                              : log.status === "IN_PROGRESS"
                              ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800"
                              : log.status === "COMPLETED"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                              : "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          {log.status === "IN_PROGRESS" ? "IN PROGRESS" : log.status}
                        </span>
                        {isAdminOrManager && (
                          <button
                            onClick={() => setTicketForUpdate(log)}
                            className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Update &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-slate-500">{log.description}</p>
                    <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-400 pt-1">
                      <span>
                        Type: <strong className="text-slate-700 dark:text-slate-300">{log.type}</strong>
                        {log.cost !== null && log.cost !== undefined ? ` • Cost: ${format(Number(log.cost))}` : ""}
                      </span>
                      <span>Started: {new Date(log.startDate).toLocaleDateString()}</span>
                      {log.performedBy && <span>Tech: {log.performedBy.name}</span>}
                      {log.reportedBy && <span>Reported: {log.reportedBy.name}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No maintenance tickets recorded for this device.</p>
            )}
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
                No activity logged for this asset yet.
              </p>
            ) : (
              <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                {recentAuditLogs.map((log: any) => {
                  const actionColor =
                    log.action === "ASSIGN"
                      ? "bg-indigo-500"
                      : log.action === "RETURN"
                      ? "bg-amber-500"
                      : log.action === "MAINTENANCE"
                      ? "bg-orange-500"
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
                      : log.action === "MAINTENANCE"
                      ? "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-800"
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

        {/* Right Column (1 Col): Printable Hardware QR Tag Label */}
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <QrCode className="h-4 w-4 text-blue-600" />
              Physical QR Tag Label
            </h2>

            {/* Printable Label Box */}
            <div
              id="printable-asset-label"
              className="p-5 bg-white text-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl flex flex-col items-center text-center space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between w-full border-b border-slate-200 pb-2 text-[10px] uppercase tracking-widest text-slate-500 font-bold">
                <span>Corporate Asset Tag</span>
                <span>IT Inventory</span>
              </div>

              {/* QR Code */}
              <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs">
                <QRCodeSVG
                  value={assetUrl}
                  size={190}
                  level="H"
                  includeMargin={true}
                />
              </div>

              <div className="space-y-1 w-full">
                <div className="font-mono text-xl font-black text-blue-700">
                  {asset.assetTag}
                </div>
                <div className="text-xs font-semibold text-slate-800 line-clamp-1">
                  {asset.model}
                </div>
                <div className="font-mono text-[11px] text-slate-500">
                  S/N: {asset.serialNumber}
                </div>
              </div>

              <div className="text-[10px] text-slate-400 border-t border-slate-100 pt-2 w-full">
                Scan with mobile camera to open live record
              </div>
            </div>

            {/* Action buttons for label */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handlePrint}
                className="w-full py-2 px-3 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm flex items-center justify-center gap-1.5 transition-colors"
              >
                <Printer className="h-4 w-4" />
                <span>Print Physical Hardware Label</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="w-full py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-600">URL Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Asset QR Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals for actions */}
      {isAdminOrManager && (
        <>
          <AssetFormModal
            isOpen={isFormModalOpen}
            onClose={() => setIsFormModalOpen(false)}
            assetToEdit={asset}
            vendors={vendors}
            departments={departments}
          />

          <AssignAssetModal
            isOpen={isAssignModalOpen}
            onClose={() => setIsAssignModalOpen(false)}
            asset={asset}
            users={users}
          />

          <ReturnAssetModal
            isOpen={isReturnModalOpen}
            onClose={() => setIsReturnModalOpen(false)}
            asset={asset}
          />

          <StatusChangeModal
            isOpen={isStatusModalOpen}
            onClose={() => setIsStatusModalOpen(false)}
            asset={asset}
          />

          <DeleteAssetModal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            asset={asset}
          />

          <LogMaintenanceModal
            isOpen={isLogMaintenanceOpen}
            onClose={() => setIsLogMaintenanceOpen(false)}
            assets={[{ id: asset.id, assetTag: asset.assetTag, model: asset.model }]}
            itUsers={itUsers}
            preselectedAssetId={asset.id}
          />

          <UpdateTicketStatusModal
            isOpen={!!ticketForUpdate}
            onClose={() => setTicketForUpdate(null)}
            ticket={ticketForUpdate}
          />
        </>
      )}

      {/* Employee Report Issue Modal */}
      <ReportIssueModal
        isOpen={isReportIssueOpen}
        onClose={() => setIsReportIssueOpen(false)}
        asset={{ id: asset.id, assetTag: asset.assetTag, model: asset.model }}
      />
    </div>
  );
}
