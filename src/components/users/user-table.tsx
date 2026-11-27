"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import {
  Laptop,
  KeyRound,
  UserX,
  Search,
  Users,
  ArrowRight,
  UserPlus,
  Edit2,
  RotateCcw,
} from "lucide-react";
import { OffboardModal } from "./offboard-modal";
import {
  CreateUserModal,
  EditUserModal,
  ReactivateUserModal,
} from "./user-modals";

interface UserItem {
  id: string;
  name: string;
  email: string;
  jobTitle: string | null;
  role: string;
  isActive?: boolean;
  department: {
    id: string;
    name: string;
    code?: string;
  } | null;
  assignedAssetsCount: number;
  licenseSeatsCount: number;
  assignedAssets: {
    id: string;
    assetTag: string;
    model: string;
    type: string;
    serialNumber: string;
  }[];
  licenseSeats: {
    id: string;
    license: {
      id: string;
      name: string;
    };
  }[];
}

interface UserTableProps {
  users: UserItem[];
  departments: { id: string; name: string }[];
  isAdmin?: boolean;
}

export function UserTable({
  users,
  departments,
  isAdmin = false,
}: UserTableProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [custodyFilter, setCustodyFilter] = useState<"ALL" | "WITH_CUSTODY" | "CLEAN">("ALL");

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editTargetUser, setEditTargetUser] = useState<UserItem | null>(null);
  const [reactivateTargetUser, setReactivateTargetUser] = useState<UserItem | null>(null);
  const [offboardTargetUser, setOffboardTargetUser] = useState<UserItem | null>(null);

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // Search
      const search = searchTerm.toLowerCase();
      const matchesSearch =
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        (u.jobTitle && u.jobTitle.toLowerCase().includes(search));

      // Department
      const matchesDept =
        selectedDept === "ALL" || u.department?.id === selectedDept;

      // Custody filter
      const totalCustody = u.assignedAssetsCount + u.licenseSeatsCount;
      const matchesCustody =
        custodyFilter === "ALL" ||
        (custodyFilter === "WITH_CUSTODY" && totalCustody > 0) ||
        (custodyFilter === "CLEAN" && totalCustody === 0);

      return matchesSearch && matchesDept && matchesCustody;
    });
  }, [users, searchTerm, selectedDept, custodyFilter]);

  // Overall statistics
  const totalEmployees = users.length;
  const employeesWithAssets = users.filter((u) => u.assignedAssetsCount > 0).length;
  const employeesWithLicenses = users.filter((u) => u.licenseSeatsCount > 0).length;
  const employeesWithCustody = users.filter(
    (u) => u.assignedAssetsCount > 0 || u.licenseSeatsCount > 0
  ).length;

  return (
    <div className="space-y-6">
      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Total Staff</span>
            <Users className="h-4 w-4" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {totalEmployees}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Holding Hardware</span>
            <Laptop className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {employeesWithAssets}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Holding SaaS Seats</span>
            <KeyRound className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {employeesWithLicenses}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Active IT Custody</span>
            <UserX className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
            {employeesWithCustody}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add User</span>
            </button>
          )}

          {/* Department filter */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          {/* Custody status filter */}
          <select
            value={custodyFilter}
            onChange={(e) =>
              setCustodyFilter(e.target.value as "ALL" | "WITH_CUSTODY" | "CLEAN")
            }
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Custody States</option>
            <option value="WITH_CUSTODY">Holding Assets or Licenses</option>
            <option value="CLEAN">Clean / No Assets</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden w-full">
        {/* Mobile Stacked Cards View (below 768px / < md) */}
        <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {filteredUsers.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="flex flex-col items-center justify-center max-w-sm mx-auto text-center space-y-2">
                <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                  <Users className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No team members found
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No employees match your active search and status filters. Try clearing your filters.
                </p>
              </div>
            </div>
          ) : (
            filteredUsers.map((u) => (
              <div key={u.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-xs shrink-0">
                      {u.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/users/${u.id}`}
                          className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate text-sm"
                          title={u.name}
                        >
                          {u.name}
                        </Link>
                        {u.isActive === false && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-400 border border-red-200 dark:border-red-800 whitespace-nowrap shrink-0">
                            Inactive
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate" title={u.email}>
                        {u.email}
                      </div>
                    </div>
                  </div>
                  <div>
                    <Badge variant="outline">{formatEnumLabel(u.role)}</Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pt-1">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {u.department ? u.department.name : "Unassigned"}
                  </span>
                  <span className="text-slate-500">{u.jobTitle || "Staff"}</span>
                </div>

                {/* Custody badges */}
                <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                  {u.assignedAssetsCount > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      <Laptop className="h-3 w-3" />
                      {u.assignedAssetsCount} device(s)
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">0 devices</span>
                  )}

                  {u.licenseSeatsCount > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      <KeyRound className="h-3 w-3" />
                      {u.licenseSeatsCount} seat(s)
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">0 seats</span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                  <Link
                    href={`/users/${u.id}`}
                    className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1"
                  >
                    <span>Manage</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>

                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditTargetUser(u)}
                        title="Edit User"
                        className="px-2 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1"
                      >
                        <Edit2 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>

                      {u.isActive === false ? (
                        <button
                          type="button"
                          onClick={() => setReactivateTargetUser(u)}
                          title="Reactivate Account"
                          className="px-2 py-1 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 transition-colors flex items-center gap-1"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reactivate</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setOffboardTargetUser(u)}
                          title="Deactivate Account"
                          className="px-2 py-1 text-xs font-semibold rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-800 transition-colors flex items-center gap-1"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          <span>Deactivate</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop & Tablet Table View (768px and above / >= md) */}
        <div className="hidden md:block w-full overflow-x-auto lg:overflow-x-visible">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-[26%] lg:w-[26%] px-3 py-2.5 font-semibold">Employee</th>
                <th className="w-[18%] lg:w-[18%] px-3 py-2.5 font-semibold">Department &amp; Title</th>
                <th className="w-[14%] lg:w-[14%] px-3 py-2.5 font-semibold min-w-[110px]">System Role</th>
                <th className="w-[12%] lg:w-[12%] px-3 py-2.5 font-semibold">Hardware Held</th>
                <th className="w-[12%] lg:w-[12%] px-3 py-2.5 font-semibold">SaaS Seats Held</th>
                <th className="w-[18%] lg:w-[18%] px-3 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center"
                  >
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto text-center space-y-2">
                      <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                        <Users className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        No team members found
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No employees match your active search and status filters. Try clearing your filters.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Name & Email */}
                      <td className="w-[26%] lg:w-[26%] px-3 py-2.5 min-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-xs shrink-0">
                            {u.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Link
                                href={`/users/${u.id}`}
                                className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate text-sm"
                                title={u.name}
                              >
                                {u.name}
                              </Link>
                              {u.isActive === false && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-400 border border-red-200 dark:border-red-800 whitespace-nowrap shrink-0">
                                  Inactive
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate" title={u.email}>
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Department & Title */}
                      <td className="w-[18%] lg:w-[18%] px-3 py-2.5 min-w-0">
                        <div className="text-slate-800 dark:text-slate-200 font-medium truncate text-sm" title={u.department ? u.department.name : "Unassigned"}>
                          {u.department ? u.department.name : "Unassigned"}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate" title={u.jobTitle || "Staff"}>
                          {u.jobTitle || "Staff"}
                        </div>
                      </td>

                      {/* Role */}
                      <td className="w-[14%] lg:w-[14%] px-3 py-2.5 min-w-[110px] whitespace-nowrap">
                        <Badge variant="outline">
                          {formatEnumLabel(u.role)}
                        </Badge>
                      </td>

                      {/* Hardware Count */}
                      <td className="w-[12%] lg:w-[12%] px-3 py-2.5">
                        {u.assignedAssetsCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 leading-5 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            <Laptop className="h-3 w-3" />
                            {u.assignedAssetsCount} device(s)
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">
                            0 devices
                          </span>
                        )}
                      </td>

                      {/* SaaS Count */}
                      <td className="w-[12%] lg:w-[12%] px-3 py-2.5">
                        {u.licenseSeatsCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 leading-5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            <KeyRound className="h-3 w-3" />
                            {u.licenseSeatsCount} seat(s)
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">
                            0 seats
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="w-[18%] lg:w-[18%] px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1 shrink-0">
                          <Link
                            href={`/users/${u.id}`}
                            className="p-1 sm:px-2 sm:py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors inline-flex items-center gap-1"
                            title="Manage Profile"
                          >
                            <span>Manage</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>

                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditTargetUser(u)}
                                title="Edit Role, Department or Title"
                                className="p-1 sm:px-2 sm:py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors inline-flex items-center gap-1"
                              >
                                <Edit2 className="h-3 w-3" />
                                <span className="hidden sm:inline">Edit</span>
                              </button>

                              {u.isActive === false ? (
                                <button
                                  type="button"
                                  onClick={() => setReactivateTargetUser(u)}
                                  title="Reactivate Account"
                                  className="p-1 sm:px-2 sm:py-1 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 transition-colors inline-flex items-center gap-1"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span className="hidden sm:inline">Reactivate</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setOffboardTargetUser(u)}
                                  title="Deactivate and Reclaim All Assets"
                                  className="p-1 sm:px-2 sm:py-1 text-xs font-semibold rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-800 transition-colors inline-flex items-center gap-1"
                                >
                                  <UserX className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">Deactivate</span>
                                </button>
                              )}
                            </>
                          )}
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

      {/* Create User Modal (Admin only) */}
      {isAdmin && (
        <CreateUserModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          departments={departments}
          onCreated={() => {
            router.refresh();
          }}
        />
      )}

      {/* Edit User Modal (Admin only) */}
      {isAdmin && editTargetUser && (
        <EditUserModal
          isOpen={!!editTargetUser}
          onClose={() => setEditTargetUser(null)}
          user={{
            id: editTargetUser.id,
            name: editTargetUser.name,
            email: editTargetUser.email,
            role: editTargetUser.role,
            jobTitle: editTargetUser.jobTitle,
            departmentId: editTargetUser.department?.id || null,
          }}
          departments={departments}
          onUpdated={() => {
            router.refresh();
          }}
        />
      )}

      {/* Reactivate User Modal (Admin only) */}
      {isAdmin && reactivateTargetUser && (
        <ReactivateUserModal
          isOpen={!!reactivateTargetUser}
          onClose={() => setReactivateTargetUser(null)}
          user={{
            id: reactivateTargetUser.id,
            name: reactivateTargetUser.name,
            email: reactivateTargetUser.email,
          }}
          onReactivated={() => {
            router.refresh();
          }}
        />
      )}

      {/* Offboarding Modal if user clicked row action */}
      {offboardTargetUser && (
        <OffboardModal
          isOpen={!!offboardTargetUser}
          onClose={() => setOffboardTargetUser(null)}
          user={{
            id: offboardTargetUser.id,
            name: offboardTargetUser.name,
            email: offboardTargetUser.email,
            isActive: offboardTargetUser.isActive,
            jobTitle: offboardTargetUser.jobTitle,
            department: offboardTargetUser.department,
          }}
          hardwareAssets={offboardTargetUser.assignedAssets}
          licenseSeats={offboardTargetUser.licenseSeats}
          onCompleted={() => {
            setOffboardTargetUser(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}