"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { departmentFormSchema } from "@/lib/validations/department";
import {
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from "@/actions/departments";
import { useCurrency } from "@/providers/currency-provider";
import { useToast } from "@/components/ui/toast";
import { Loader2, AlertCircle, Building2, Trash2 } from "lucide-react";

interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  costCenter: string | null;
  monthlyBudget: number;
}

// ============================================================================
// 1. CREATE & EDIT DEPARTMENT MODAL
// ============================================================================
interface DepartmentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  departmentToEdit?: DepartmentItem | null;
  onSuccess?: () => void;
}

export function DepartmentFormModal({
  isOpen,
  onClose,
  departmentToEdit,
  onSuccess,
}: DepartmentFormModalProps) {
  const isEdit = !!departmentToEdit;
  const { rate } = useCurrency();
  const { toast } = useToast();

  const [name, setName] = useState(departmentToEdit?.name || "");
  const [code, setCode] = useState(departmentToEdit?.code || "");
  const [costCenter, setCostCenter] = useState(departmentToEdit?.costCenter || "");
  const [monthlyBudget, setMonthlyBudget] = useState(
    departmentToEdit ? String(departmentToEdit.monthlyBudget) : "5000"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const budgetNum = parseFloat(monthlyBudget) || 0;
  const inrPreview = Math.round(budgetNum * rate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);

    const validation = departmentFormSchema.safeParse({
      name,
      code,
      costCenter: costCenter || null,
      monthlyBudget: parseFloat(monthlyBudget) || 0,
    });

    if (!validation.success) {
      const errs: Record<string, string> = {};
      for (const issue of validation.error.issues) {
        const fieldName = String(issue.path[0]);
        if (!errs[fieldName]) errs[fieldName] = issue.message;
      }
      setFieldErrors(errs);
      setError("Please fix the highlighted field errors below.");
      toast({
        title: "Validation Error",
        description: "Please check your department form fields.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const parsed = validation.data;
      const res = isEdit && departmentToEdit
        ? await updateDepartment(departmentToEdit.id, parsed)
        : await createDepartment(parsed);

      if (!res.success) {
        setError(res.error || "Failed to save department.");
        toast({
          title: "Error Saving Department",
          description: res.error || "Failed to save department.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Success",
        description: isEdit
          ? `Department "${parsed.name}" updated successfully.`
          : `Department "${parsed.name}" created successfully.`,
        variant: "success",
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      toast({
        title: "Error",
        description: err?.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Department: ${departmentToEdit?.name}` : "Create New Department"}
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Department Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Engineering"
              className={`w-full px-3 py-2 rounded-lg text-sm border ${
                fieldErrors.name
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.name && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Code *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ENG"
              maxLength={10}
              className={`w-full px-3 py-2 rounded-lg text-sm font-mono uppercase border ${
                fieldErrors.code
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.code && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.code}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Cost Center (Optional)
          </label>
          <input
            type="text"
            value={costCenter}
            onChange={(e) => setCostCenter(e.target.value)}
            placeholder="e.g. CC-ENG-101"
            className={`w-full px-3 py-2 rounded-lg text-sm font-mono border ${
              fieldErrors.costCenter
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
            } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
          />
          {fieldErrors.costCenter && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.costCenter}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Monthly IT Budget (USD) *
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
              $
            </span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              placeholder="5000.00"
              className={`w-full pl-8 pr-3 py-2 rounded-lg text-sm border ${
                fieldErrors.monthlyBudget
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
          </div>
          {fieldErrors.monthlyBudget && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.monthlyBudget}</p>
          )}
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
            <span>Stored in USD</span>
            <span>Est. ₹{inrPreview.toLocaleString("en-IN")} INR @ {rate.toFixed(2)}</span>
          </div>
        </div>

        <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center gap-1.5 shadow-sm"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <Building2 className="h-3.5 w-3.5" />
            <span>{isEdit ? "Update Department" : "Create Department"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 2. DELETE DEPARTMENT MODAL
// ============================================================================
interface DeleteDepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  department: {
    id: string;
    name: string;
    code: string;
    userCount: number;
    assetCount: number;
    licenseCount: number;
  } | null;
  onSuccess?: () => void;
}

export function DeleteDepartmentModal({
  isOpen,
  onClose,
  department,
  onSuccess,
}: DeleteDepartmentModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (!department) return null;

  const totalReferences =
    department.userCount + department.assetCount + department.licenseCount;
  const isBlocked = totalReferences > 0;

  const handleDelete = async () => {
    if (isBlocked) return;
    setError(null);
    setLoading(true);

    try {
      const res = await deleteDepartment(department.id);
      if (!res.success) {
        setError(res.error || "Failed to delete department.");
        toast({
          title: "Error Deleting Department",
          description: res.error || "Failed to delete department.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Department Deleted",
        description: `Department "${department.name}" was permanently deleted.`,
        variant: "success",
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      toast({
        title: "Error",
        description: err?.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Delete Department: ${department.name}`}
    >
      <div className="space-y-4 pt-1">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isBlocked ? (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs space-y-2 text-amber-800 dark:text-amber-300">
            <p className="font-semibold text-sm">Cannot Delete Referenced Department</p>
            <p>
              This department is currently referenced by:
            </p>
            <ul className="list-disc list-inside space-y-1 font-mono text-[11px]">
              {department.userCount > 0 && <li>{department.userCount} active employee(s)</li>}
              {department.assetCount > 0 && <li>{department.assetCount} hardware asset(s)</li>}
              {department.licenseCount > 0 && <li>{department.licenseCount} SaaS license(s)</li>}
            </ul>
            <p className="text-[11px] text-amber-700 dark:text-amber-400 pt-1">
              Please reassign these records to another department before deleting.
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to permanently delete department{" "}
            <span className="font-semibold text-slate-900 dark:text-white">
              {department.name} ({department.code})
            </span>
            ? This action cannot be undone.
          </p>
        )}

        <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isBlocked ? "Close" : "Cancel"}
          </button>
          {!isBlocked && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center gap-1.5 shadow-sm"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Department</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
