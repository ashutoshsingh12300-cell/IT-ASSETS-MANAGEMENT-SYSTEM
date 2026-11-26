"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import {
  Laptop,
  KeyRound,
  UserX,
  ArrowLeft,
  Calendar,
  Building2,
  Mail,
  CheckCircle,
  Clock,
  ExternalLink,
  History,
  Edit2,
  RotateCcw,
} from "lucide-react";
import { OffboardModal } from "./offboard-modal";
import { EditUserModal, ReactivateUserModal, ResetPasswordModal } from "./user-modals";

interface HardwareAssetItem {
  id: string;
  assetTag: string;
  serialNumber: string;
  model: string;
  type: string;
  status: string;
  location: string | null;
  assignedDate: string | null;
  vendor?: { name: string } | null;
}

interface LicenseSeatItem {
  id: string;
  licenseId: string;
  assignedDate: string;
  lastUsedAt: string | null;
  license: {
    id: string;
    name: string;
    category: string | null;
    billingCycle: string;
    costPerCycle: number;
    renewalDate: string;
    vendor?: { name: string } | null;
  };
}

interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  createdAt: string;
  details: any;
  actor?: { name: string; email: string } | null;
}

interface UserDetailViewProps {
  user: {
    id: string;
    name: string;
    email: string;
    jobTitle: string | null;
    role: string;
    isActive?: boolean;
    createdAt: string;
    department: { id: string; name: string; code?: string } | null;
  };
  assignedAssets: HardwareAssetItem[];
  licenseSeats: LicenseSeatItem[];
  recentAuditLogs: AuditLogItem[];
  isAdmin?: boolean;
  departments?: { id: string; name: string }[];
  currentUserId?: string;
}

export function UserDetailView({
  user,
  assignedAssets,
  licenseSeats,
  recentAuditLogs,
  isAdmin = false,
  departments = [],
  currentUserId,
}: UserDetailViewProps) {
  const router = useRouter();
  const [isOffboardOpen, setIsOffboardOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isReactivateOpen, setIsReactivateOpen] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);

  const hasCustody = assignedAssets.length > 0 || licenseSeats.length > 0;

  return (
    <div className="space-y-8">
      {/* Top Bar with Breadcrumb and Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-1">
            <Link
              href="/users"
              className="flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Employees &amp; Offboarding
            </Link>
            <span>/</span>
            <span className="text-slate-800 dark:text-slate-200 font-medium">
              {user.name}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Employee Profile &amp; IT Custody
          </h1>
        </div>

        {/* Action Buttons for Admin */}
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              onClick={() => setIsEditOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Edit2 className="h-3.5 w-3.5" />
              <span>Edit User</span>
            </button>
          )}

          {isAdmin && currentUserId !== user.id && (
            <button
              onClick={() => setIsResetPasswordOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>Reset Password</span>
            </button>
          )}

          {isAdmin && user.isActive === false && (
            <button
              onClick={() => setIsReactivateOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reactivate User</span>
            </button>
          )}

          {isAdmin && user.isActive !== false && (
            <button
              onClick={() => setIsOffboardOpen(true)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition-all ${
                hasCustody
                  ? "bg-red-600 hover:bg-red-700 text-white shadow-red-500/20"
                  : "bg-slate-800 hover:bg-slate-900 text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              }`}
            >
              <UserX className="h-3.5 w-3.5" />
              <span>Deactivate Employee</span>
            </button>
          )}

          {user.isActive === false && !isAdmin && (
            <div className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 flex items-center gap-1.5">
              <UserX className="h-3.5 w-3.5" />
              <span>Account Inactive</span>
            </div>
          )}
        </div>
      </div>

      {/* User Info Overview Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center text-xl font-bold shadow-md">
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {user.name}
                </h2>
                <Badge variant="outline">
                  {formatEnumLabel(user.role)}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-sm text-slate-500 dark:text-slate-400 mt-1">
                <span className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {user.email}
                </span>
                <span className="flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {user.department
                    ? `${user.department.name} (${user.department.code})`
                    : "No Department"}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 shrink-0">
            <div className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Hardware Assigned
              </span>
              <div className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-0.5 flex items-center gap-1.5">
                <Laptop className="h-4 w-4" />
                {assignedAssets.length}
              </div>
            </div>
            <div className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                SaaS Licenses
              </span>
              <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 flex items-center gap-1.5">
                <KeyRound className="h-4 w-4" />
                {licenseSeats.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custody Breakdown: Hardware & SaaS in 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hardware Assets Section */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Laptop className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Hardware Assets in Custody
                </h3>
                <p className="text-xs text-slate-500">
                  {assignedAssets.length} active device(s) assigned
                </p>
              </div>
            </div>
          </div>

          {assignedAssets.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
              <CheckCircle className="h-7 w-7 text-emerald-500 mx-auto mb-1" />
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No Hardware in Custody
              </div>
              <p className="text-xs text-slate-500">
                All physical equipment has been returned or unassigned.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {assignedAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 hover:border-blue-400 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/assets/${asset.assetTag}`}
                        className="font-mono font-bold text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                      >
                        {asset.assetTag}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                        {formatEnumLabel(asset.type)}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {asset.model}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      SN: {asset.serialNumber} &bull; Assigned:{" "}
                      {asset.assignedDate
                        ? new Date(asset.assignedDate).toLocaleDateString()
                        : "N/A"}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <Link
                      href={`/assets/${asset.assetTag}`}
                      className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-all inline-block"
                    >
                      View Asset &rarr;
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SaaS Licenses Section */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Active SaaS License Seats
                </h3>
                <p className="text-xs text-slate-500">
                  {licenseSeats.length} active seat assignment(s)
                </p>
              </div>
            </div>
          </div>

          {licenseSeats.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
              <CheckCircle className="h-7 w-7 text-emerald-500 mx-auto mb-1" />
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No Active SaaS Seats
              </div>
              <p className="text-xs text-slate-500">
                This employee currently occupies 0 software license seats.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {licenseSeats.map((seat) => {
                const isStale = seat.lastUsedAt
                  ? Date.now() - new Date(seat.lastUsedAt).getTime() >
                    30 * 24 * 60 * 60 * 1000
                  : false;

                return (
                  <div
                    key={seat.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 hover:border-indigo-400 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/licenses/${seat.license.id}`}
                          className="font-bold text-sm text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          {seat.license.name}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                        <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {seat.license.category}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Vendor: {seat.license.vendor?.name || "Independent"} &bull; Assigned:{" "}
                        {new Date(seat.assignedDate).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-1 text-[11px]">
                        {isStale ? (
                          <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Stale (last active:{" "}
                            {seat.lastUsedAt
                              ? new Date(seat.lastUsedAt).toLocaleDateString()
                              : "Never"}
                            )
                          </span>
                        ) : (
                          <span className="text-slate-500 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Last active:{" "}
                            {seat.lastUsedAt
                              ? new Date(seat.lastUsedAt).toLocaleDateString()
                              : "Recently"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <Link
                        href={`/licenses/${seat.license.id}`}
                        className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-all inline-block"
                      >
                        View License &rarr;
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Audit History Log for this User */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <History className="h-5 w-5 text-slate-600 dark:text-slate-400" />
          <h3 className="font-bold text-slate-900 dark:text-white text-base">
            Recent Audit Trail for Employee
          </h3>
        </div>

        {recentAuditLogs.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            No audit records found for this employee.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {recentAuditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                      log.action === "MAINTENANCE"
                        ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {log.entityType}
                  </span>
                  {log.details?.event && (
                    <span className="text-slate-500">
                      &bull; {log.details.event}
                    </span>
                  )}
                  {log.details?.title && (
                    <span className="text-slate-500">
                      &bull; {log.details.title}
                    </span>
                  )}
                  {log.details?.reason && (
                    <span className="text-slate-500">
                      &bull; {log.details.reason}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit User Modal */}
      {isAdmin && isEditOpen && (
        <EditUserModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          user={{
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            jobTitle: user.jobTitle,
            departmentId: user.department?.id || null,
          }}
          departments={departments}
          onUpdated={() => {
            router.refresh();
          }}
        />
      )}

      {/* Reactivate User Modal */}
      {isAdmin && isReactivateOpen && (
        <ReactivateUserModal
          isOpen={isReactivateOpen}
          onClose={() => setIsReactivateOpen(false)}
          user={{
            id: user.id,
            name: user.name,
            email: user.email,
          }}
          onReactivated={() => {
            router.refresh();
          }}
        />
      )}

      {/* Reset Password Modal */}
      {isAdmin && isResetPasswordOpen && (
        <ResetPasswordModal
          isOpen={isResetPasswordOpen}
          onClose={() => setIsResetPasswordOpen(false)}
          user={{
            id: user.id,
            name: user.name,
            email: user.email,
          }}
          onResetSuccess={() => {
            router.refresh();
          }}
        />
      )}

      {/* Offboarding Modal */}
      <OffboardModal
        isOpen={isOffboardOpen}
        onClose={() => setIsOffboardOpen(false)}
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          isActive: user.isActive,
          jobTitle: user.jobTitle,
          department: user.department,
        }}
        hardwareAssets={assignedAssets}
        licenseSeats={licenseSeats}
        onCompleted={() => {
          router.refresh();
        }}
      />
    </div>
  );
}