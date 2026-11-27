"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Search,
  Plus,
  Edit2,
  Trash2,
  Users,
  Laptop,
  KeyRound,
  DollarSign,
} from "lucide-react";
import { useCurrency } from "@/providers/currency-provider";
import {
  DepartmentFormModal,
  DeleteDepartmentModal,
} from "./department-modals";

interface DepartmentRow {
  id: string;
  name: string;
  code: string;
  costCenter: string | null;
  monthlyBudget: number;
  usersCount: number;
  hardwareAssetsCount: number;
  saasLicensesCount: number;
}

interface DepartmentTableProps {
  departments: DepartmentRow[];
}

export function DepartmentTable({ departments }: DepartmentTableProps) {
  const router = useRouter();
  const { format } = useCurrency();

  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [departmentToEdit, setDepartmentToEdit] = useState<DepartmentRow | null>(null);
  const [departmentToDelete, setDepartmentToDelete] = useState<DepartmentRow | null>(null);

  // Filtered rows
  const filteredDepartments = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return departments;

    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.costCenter && d.costCenter.toLowerCase().includes(q))
    );
  }, [departments, searchTerm]);

  // Overall metrics
  const totalBudgetUSD = departments.reduce((acc, d) => acc + d.monthlyBudget, 0);

  return (
    <div className="space-y-6">
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Total Departments</span>
            <Building2 className="h-4 w-4" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {departments.length}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Total Monthly IT Budget</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {format(totalBudgetUSD)}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Average Budget / Dept</span>
            <Building2 className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {format(departments.length ? totalBudgetUSD / departments.length : 0)}
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Add Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search departments by name, code, or cost center..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Add Department</span>
        </button>
      </div>

      {/* Departments Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden w-full">
        {/* Mobile Stacked Cards View (below 768px / < md) */}
        <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {filteredDepartments.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-400">
              <Building2 className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                No departments found
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {searchTerm
                  ? "No departments match your search."
                  : "Click 'Add Department' to define your first corporate unit."}
              </p>
            </div>
          ) : (
            filteredDepartments.map((dept) => {
              const totalRefs =
                dept.usersCount + dept.hardwareAssetsCount + dept.saasLicensesCount;

              return (
                <div key={dept.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-bold flex items-center justify-center text-xs shrink-0 border border-blue-200 dark:border-blue-800">
                        {dept.code}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white text-sm">
                          {dept.name}
                        </div>
                        <div className="text-xs font-mono text-slate-400">
                          Code: {dept.code} {dept.costCenter && `• CC: ${dept.costCenter}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDepartmentToEdit(dept)}
                        title="Edit Department"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDepartmentToDelete(dept)}
                        disabled={totalRefs > 0}
                        title={totalRefs > 0 ? "Cannot delete: Department is in use" : "Delete Department"}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          totalRefs > 0
                            ? "border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 cursor-not-allowed"
                            : "border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Monthly Budget</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {format(dept.monthlyBudget)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      <Users className="h-3 w-3 text-slate-400" />
                      {dept.usersCount} staff
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300">
                      <Laptop className="h-3 w-3 text-blue-500" />
                      {dept.hardwareAssetsCount} assets
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                      <KeyRound className="h-3 w-3 text-indigo-500" />
                      {dept.saasLicensesCount} licenses
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop & Tablet Table View (768px and above / >= md) */}
        <div className="hidden md:block w-full overflow-x-auto lg:overflow-x-visible">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-[32%] lg:w-[28%] px-3 py-2.5 font-semibold">Department</th>
                <th className="hidden lg:table-cell lg:w-[18%] px-3 py-2.5 font-semibold">Cost Center</th>
                <th className="w-[22%] lg:w-[18%] px-3 py-2.5 font-semibold">Monthly Budget</th>
                <th className="w-[30%] lg:w-[24%] px-3 py-2.5 font-semibold">Associated Records</th>
                <th className="w-[16%] lg:w-[12%] px-3 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDepartments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    <Building2 className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300">
                      No departments found
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchTerm
                        ? "No departments match your search."
                        : "Click 'Add Department' to define your first corporate unit."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredDepartments.map((dept) => {
                  const totalRefs =
                    dept.usersCount + dept.hardwareAssetsCount + dept.saasLicensesCount;

                  return (
                    <tr
                      key={dept.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Name & Code */}
                      <td className="w-[32%] lg:w-[28%] px-3 py-2.5 min-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-8 w-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-bold flex items-center justify-center text-xs shrink-0 border border-blue-200 dark:border-blue-800">
                            {dept.code}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-slate-900 dark:text-white truncate text-sm" title={dept.name}>
                              {dept.name}
                            </div>
                            <div className="text-xs font-mono text-slate-400 truncate" title={`Code: ${dept.code} ${dept.costCenter ? `• CC: ${dept.costCenter}` : ""}`}>
                              Code: {dept.code} {dept.costCenter && <span className="lg:hidden">• CC: {dept.costCenter}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Cost Center (hidden on tablet) */}
                      <td className="hidden lg:table-cell lg:w-[18%] px-3 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400 truncate">
                        {dept.costCenter ? (
                          <span className="truncate block" title={dept.costCenter}>{dept.costCenter}</span>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>

                      {/* Monthly Budget */}
                      <td className="w-[22%] lg:w-[18%] px-3 py-2.5">
                        <div className="font-semibold text-slate-900 dark:text-white font-mono text-xs truncate" title={format(dept.monthlyBudget)}>
                          {format(dept.monthlyBudget)}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">per month</div>
                      </td>

                      {/* Associated Records */}
                      <td className="w-[30%] lg:w-[24%] px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            title={`${dept.usersCount} Active Employees`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0"
                          >
                            <Users className="h-3 w-3 text-slate-400" />
                            {dept.usersCount}
                          </span>
                          <span
                            title={`${dept.hardwareAssetsCount} Hardware Assets`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
                          >
                            <Laptop className="h-3 w-3 text-blue-500" />
                            {dept.hardwareAssetsCount}
                          </span>
                          <span
                            title={`${dept.saasLicensesCount} SaaS Licenses`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 whitespace-nowrap shrink-0"
                          >
                            <KeyRound className="h-3 w-3 text-indigo-500" />
                            {dept.saasLicensesCount}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="w-[16%] lg:w-[12%] px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setDepartmentToEdit(dept)}
                            title="Edit Department"
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDepartmentToDelete(dept)}
                            disabled={totalRefs > 0}
                            title={
                              totalRefs > 0
                                ? "Cannot delete: Department is in use"
                                : "Delete Department"
                            }
                            className={`p-1 rounded-lg border transition-colors ${
                              totalRefs > 0
                                ? "border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 cursor-not-allowed"
                                : "border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            }`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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

      {/* Create Modal */}
      {isCreateModalOpen && (
        <DepartmentFormModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* Edit Modal */}
      {departmentToEdit && (
        <DepartmentFormModal
          isOpen={!!departmentToEdit}
          onClose={() => setDepartmentToEdit(null)}
          departmentToEdit={departmentToEdit}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* Delete Modal */}
      {departmentToDelete && (
        <DeleteDepartmentModal
          isOpen={!!departmentToDelete}
          onClose={() => setDepartmentToDelete(null)}
          department={{
            id: departmentToDelete.id,
            name: departmentToDelete.name,
            code: departmentToDelete.code,
            userCount: departmentToDelete.usersCount,
            assetCount: departmentToDelete.hardwareAssetsCount,
            licenseCount: departmentToDelete.saasLicensesCount,
          }}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}
