"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { BillingCycle, LicenseStatus } from "@prisma/client";
import {
  LicenseFormValues,
  licenseFormSchema,
  calculateMonthlyCost,
} from "@/lib/validations/license";
import {
  createLicense,
  updateLicense,
  deleteLicense,
  assignSeat,
  revokeSeat,
} from "@/actions/licenses";
import { Loader2, AlertCircle, Trash2, UserMinus, UserPlus } from "lucide-react";
import { useCurrency } from "@/providers/currency-provider";
import { useToast } from "@/components/ui/toast";

interface OptionItem {
  id: string;
  name: string;
}

interface UserOptionItem {
  id: string;
  name: string;
  email: string;
  departmentName?: string;
}

// ============================================================================
// 1. CREATE & EDIT LICENSE MODAL
// ============================================================================
interface LicenseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  licenseToEdit?: any | null;
  vendors: OptionItem[];
  departments: OptionItem[];
}

export function LicenseFormModal({
  isOpen,
  onClose,
  licenseToEdit,
  vendors,
  departments,
}: LicenseFormModalProps) {
  const isEdit = !!licenseToEdit;

  const [formData, setFormData] = useState<Partial<LicenseFormValues>>({
    name: licenseToEdit?.name || "",
    category: licenseToEdit?.category || "Productivity",
    licenseKey: licenseToEdit?.licenseKey || "",
    billingCycle: licenseToEdit?.billingCycle || BillingCycle.ANNUAL,
    costPerCycle: licenseToEdit?.costPerCycle ? Number(licenseToEdit.costPerCycle) : 1200,
    renewalDate: licenseToEdit?.renewalDate
      ? new Date(licenseToEdit.renewalDate).toISOString().split("T")[0]
      : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    totalSeats: licenseToEdit?.totalSeats || 10,
    status: licenseToEdit?.status || LicenseStatus.ACTIVE,
    vendorId: licenseToEdit?.vendorId || "",
    departmentId: licenseToEdit?.departmentId || "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { currency, format } = useCurrency();
  const { toast } = useToast();

  const monthlyEquivalent = calculateMonthlyCost(
    Number(formData.costPerCycle) || 0,
    formData.billingCycle || BillingCycle.ANNUAL
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    const result = licenseFormSchema.safeParse(formData);
    if (!result.success) {
      const errs: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const fieldName = String(issue.path[0]);
        if (!errs[fieldName]) {
          errs[fieldName] = issue.message;
        }
      }
      setFieldErrors(errs);
      setError("Please fix the highlighted field errors below.");
      toast({
        title: "Validation Error",
        description: "Please check the form inputs.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const validated = result.data;
      const res = isEdit
        ? await updateLicense(licenseToEdit.id, validated)
        : await createLicense(validated);

      if (!res.success) {
        setError(res.error || "Failed to save license");
        toast({
          title: "Error Saving License",
          description: res.error || "Failed to save license",
          variant: "destructive",
        });
        setLoading(false);
      } else {
        toast({
          title: "Success",
          description: isEdit
            ? `License "${validated.name}" updated successfully.`
            : `License "${validated.name}" created successfully.`,
          variant: "success",
        });
        setLoading(false);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
      toast({
        title: "Error",
        description: err.message || "An unexpected error occurred",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit SaaS License: ${licenseToEdit.name}` : "Add New SaaS License"}
      description="Track subscription software, manage total seat capacities, and monitor amortized spend."
      className="max-w-2xl max-h-[90vh] overflow-y-auto"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Subscription Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. GitHub Enterprise, Slack Business+"
              value={formData.name || ""}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.name
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.name && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Category
            </label>
            <input
              type="text"
              placeholder="e.g. Developer Tools, Design, Security"
              value={formData.category || ""}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.category
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.category && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.category}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Billing Cycle *
            </label>
            <select
              value={formData.billingCycle || BillingCycle.ANNUAL}
              onChange={(e) =>
                setFormData({ ...formData, billingCycle: e.target.value as BillingCycle })
              }
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.billingCycle
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            >
              <option value={BillingCycle.MONTHLY}>Monthly</option>
              <option value={BillingCycle.QUARTERLY}>Quarterly</option>
              <option value={BillingCycle.ANNUAL}>Annual</option>
            </select>
            {fieldErrors.billingCycle && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.billingCycle}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Cost (USD) *
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={formData.costPerCycle ?? ""}
              onChange={(e) =>
                setFormData({ ...formData, costPerCycle: parseFloat(e.target.value) || 0 })
              }
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.costPerCycle
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.costPerCycle && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.costPerCycle}</p>
            )}
            {currency === "INR" && (
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                ≈ {format(Number(formData.costPerCycle || 0))}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Total Seats Capacity *
            </label>
            <input
              type="number"
              min="1"
              required
              value={formData.totalSeats ?? ""}
              onChange={(e) =>
                setFormData({ ...formData, totalSeats: parseInt(e.target.value, 10) || 1 })
              }
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.totalSeats
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.totalSeats && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.totalSeats}</p>
            )}
          </div>
        </div>

        {/* Calculated Monthly Equivalent Banner */}
        <div className="p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-lg flex items-center justify-between text-xs">
          <span className="text-blue-800 dark:text-blue-300">
            Calculated Monthly-Equivalent Cost:
          </span>
          <span className="font-bold text-sm text-blue-900 dark:text-blue-200 font-mono">
            {format(monthlyEquivalent)} / mo
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Renewal Date *
            </label>
            <input
              type="date"
              required
              value={formData.renewalDate || ""}
              onChange={(e) => setFormData({ ...formData, renewalDate: e.target.value })}
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.renewalDate
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.renewalDate && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.renewalDate}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Status *
            </label>
            <select
              value={formData.status || LicenseStatus.ACTIVE}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value as LicenseStatus })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value={LicenseStatus.ACTIVE}>ACTIVE</option>
              <option value={LicenseStatus.EXPIRED}>EXPIRED</option>
              <option value={LicenseStatus.CANCELLED}>CANCELLED</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Software Vendor
            </label>
            <select
              value={formData.vendorId || ""}
              onChange={(e) => setFormData({ ...formData, vendorId: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="">-- None / Select Vendor --</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Chargeback Department
            </label>
            <select
              value={formData.departmentId || ""}
              onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="">-- None / General Corporate --</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            License Key / Subscription ID
          </label>
          <input
            type="text"
            placeholder="e.g. LIC-ABC-987123"
            value={formData.licenseKey || ""}
            onChange={(e) => setFormData({ ...formData, licenseKey: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
          />
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>{isEdit ? "Update License" : "Create License"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 2. ASSIGN SEAT MODAL
// ============================================================================
interface AssignSeatModalProps {
  isOpen: boolean;
  onClose: () => void;
  license: any;
  availableUsers: UserOptionItem[];
}

export function AssignSeatModal({
  isOpen,
  onClose,
  license,
  availableUsers,
}: AssignSeatModalProps) {
  const [selectedUserId, setSelectedUserId] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (!license) return null;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      setError("Please select an employee to allocate this seat to.");
      return;
    }
    setLoading(true);
    setError(null);

    const res = await assignSeat(license.id, selectedUserId, notes);
    if (!res.success) {
      setError(res.error || "Failed to assign seat");
      toast({
        title: "Seat Allocation Failed",
        description: res.error || "Failed to assign seat",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Seat Allocated",
        description: `Seat allocated successfully under ${license.name}.`,
        variant: "success",
      });
      setLoading(false);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Allocate Seat: ${license.name}`}
      description="Select an employee to allocate an active seat. Runs inside a transactional boundary."
    >
      <form onSubmit={handleAssign} className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Select Employee *
          </label>
          <select
            required
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="">-- Choose employee --</option>
            {availableUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email}) {u.departmentName ? `• ${u.departmentName}` : ""}
              </option>
            ))}
          </select>
          {availableUsers.length === 0 && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
              All employees already have a seat for this license.
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Allocation Notes
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Access approved by engineering manager for project kickoff."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || availableUsers.length === 0}
            className="px-4 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            <span>Allocate Seat</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 3. REVOKE SEAT MODAL
// ============================================================================
interface RevokeSeatModalProps {
  isOpen: boolean;
  onClose: () => void;
  seat: any | null;
}

export function RevokeSeatModal({ isOpen, onClose, seat }: RevokeSeatModalProps) {
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (!seat) return null;

  const handleRevoke = async () => {
    setLoading(true);
    setError(null);

    const res = await revokeSeat(seat.id, notes);
    if (!res.success) {
      setError(res.error || "Failed to revoke seat");
      toast({
        title: "Revocation Failed",
        description: res.error || "Failed to revoke seat",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Seat Revoked",
        description: `License access revoked for ${seat.user?.name || "employee"}.`,
        variant: "success",
      });
      setLoading(false);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Revoke License Seat"
      description="Revoking this seat removes access for this employee and makes the seat available for reallocation."
    >
      <div className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl space-y-1 text-xs text-amber-900 dark:text-amber-200">
          <p className="font-semibold text-sm">
            Employee: {seat.user?.name} ({seat.user?.email})
          </p>
          <p>
            Assigned Date: {new Date(seat.assignedAt).toLocaleDateString()}
          </p>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Revocation Reason / Notes
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Employee offboarding or lack of activity over 45 days."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRevoke}
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserMinus className="h-4 w-4" />}
            <span>Confirm Revocation</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ============================================================================
// 4. DELETE LICENSE MODAL
// ============================================================================
interface DeleteLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  license: any | null;
}

export function DeleteLicenseModal({
  isOpen,
  onClose,
  license,
}: DeleteLicenseModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedRevoke, setConfirmedRevoke] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      setConfirmedRevoke(false);
      setError(null);
    }
  }, [isOpen, license?.id]);

  if (!license) return null;

  const activeSeatsCount =
    typeof license._count?.seats === "number"
      ? license._count.seats
      : Array.isArray(license.seats)
      ? license.seats.length
      : 0;

  const handleDelete = async () => {
    setLoading(true);
    setError(null);

    const res = await deleteLicense(
      license.id,
      activeSeatsCount > 0 ? confirmedRevoke : false
    );
    if (!res.success) {
      setError(res.error || "Failed to delete license");
      toast({
        title: "Delete Failed",
        description: res.error || "Failed to delete license",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Subscription Deleted",
        description: `License "${license.name}" has been permanently deleted.`,
        variant: "success",
      });
      setLoading(false);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete SaaS Subscription"
      description="Permanently delete this SaaS subscription and all of its seat allocations."
    >
      <div className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl space-y-1 text-xs text-red-800 dark:text-red-300">
          <p className="font-semibold text-sm">
            Are you sure you want to delete {license.name}?
          </p>
          <p>
            This will permanently remove the subscription from the database.
          </p>
        </div>

        {activeSeatsCount > 0 && (
          <div className="space-y-2">
            <div className="p-3 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                This license currently has <strong>{activeSeatsCount}</strong> active assigned seat{activeSeatsCount > 1 ? "s" : ""}. Deleting will immediately revoke access for all assigned employees.
              </span>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 cursor-pointer text-xs text-amber-900 dark:text-amber-200 hover:bg-amber-100/50 transition-colors">
              <input
                type="checkbox"
                checked={confirmedRevoke}
                onChange={(e) => setConfirmedRevoke(e.target.checked)}
                className="mt-0.5 rounded border-amber-400 text-red-600 focus:ring-red-500"
              />
              <span className="font-semibold">
                Confirm: delete license and revoke {activeSeatsCount} seat{activeSeatsCount > 1 ? "s" : ""}
              </span>
            </label>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading || (activeSeatsCount > 0 && !confirmedRevoke)}
            className="px-4 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            <span>
              {activeSeatsCount > 0
                ? `Delete license and revoke ${activeSeatsCount} seat${activeSeatsCount > 1 ? "s" : ""}`
                : "Permanently Delete"}
            </span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
