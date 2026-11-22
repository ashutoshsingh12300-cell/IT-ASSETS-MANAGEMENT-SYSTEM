"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { AssetFormValues, assetFormSchema } from "@/lib/validations/asset";
import { AssetStatus, AssetType } from "@prisma/client";
import {
  createAsset,
  updateAsset,
  deleteAsset,
  assignAsset,
  returnAsset,
  changeAssetStatus,
} from "@/actions/assets";
import { Loader2, AlertCircle, Trash2 } from "lucide-react";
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
// 1. CREATE & EDIT ASSET MODAL
// ============================================================================
interface AssetFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  assetToEdit?: any | null;
  vendors: OptionItem[];
  departments: OptionItem[];
}

export function AssetFormModal({
  isOpen,
  onClose,
  assetToEdit,
  vendors,
  departments,
}: AssetFormModalProps) {
  const isEdit = !!assetToEdit;

  const [formData, setFormData] = useState<Partial<AssetFormValues>>({
    assetTag: assetToEdit?.assetTag || "",
    serialNumber: assetToEdit?.serialNumber || "",
    model: assetToEdit?.model || "",
    type: assetToEdit?.type || AssetType.LAPTOP,
    status: assetToEdit?.status || AssetStatus.IN_STORAGE,
    purchaseCost: assetToEdit?.purchaseCost ? Number(assetToEdit.purchaseCost) : 1500,
    purchaseDate: assetToEdit?.purchaseDate
      ? new Date(assetToEdit.purchaseDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    warrantyExpires: assetToEdit?.warrantyExpires
      ? new Date(assetToEdit.warrantyExpires).toISOString().split("T")[0]
      : "",
    location: assetToEdit?.location || "HQ IT Storage Locker B",
    vendorId: assetToEdit?.vendorId || "",
    departmentId: assetToEdit?.departmentId || "",
    notes: assetToEdit?.notes || "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { currency, format } = useCurrency();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    const result = assetFormSchema.safeParse(formData);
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
        ? await updateAsset(assetToEdit.id, validated)
        : await createAsset(validated);

      if (!res.success) {
        setError(res.error || "Failed to save asset");
        toast({
          title: "Error Saving Asset",
          description: res.error || "Failed to save asset",
          variant: "destructive",
        });
        setLoading(false);
      } else {
        toast({
          title: "Success",
          description: isEdit
            ? `Asset ${validated.assetTag} updated successfully.`
            : `Asset ${validated.assetTag} created successfully.`,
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
      title={isEdit ? `Edit Hardware Asset: ${assetToEdit.assetTag}` : "Add New Hardware Asset"}
      description="Fill in the details below. All fields are validated before being saved."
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
              Asset Tag *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. ASSET-LAP-051"
              value={formData.assetTag || ""}
              onChange={(e) => setFormData({ ...formData, assetTag: e.target.value })}
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.assetTag
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.assetTag && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.assetTag}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Serial Number *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. SN-LAP-98124"
              value={formData.serialNumber || ""}
              onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.serialNumber
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.serialNumber && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.serialNumber}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Model Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. MacBook Pro 16 M3 Max"
              value={formData.model || ""}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.model
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.model && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.model}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Asset Type *
            </label>
            <select
              value={formData.type || AssetType.LAPTOP}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as AssetType })}
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.type
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            >
              {Object.values(AssetType).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {fieldErrors.type && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.type}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Status *
            </label>
            <select
              value={formData.status || AssetStatus.IN_STORAGE}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as AssetStatus })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {Object.values(AssetStatus)
                .filter((s) => s !== AssetStatus.ASSIGNED || assetToEdit?.assignedToId)
                .map((s) => (
                  <option key={s} value={s}>
                    {s.replace("_", " ")}
                  </option>
                ))}
            </select>
            {fieldErrors.status && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.status}</p>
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
              value={formData.purchaseCost ?? ""}
              onChange={(e) => setFormData({ ...formData, purchaseCost: parseFloat(e.target.value) || 0 })}
              className={`w-full px-3 py-2 text-sm rounded-lg border ${
                fieldErrors.purchaseCost
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-800"
              } bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
            />
            {fieldErrors.purchaseCost && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.purchaseCost}</p>
            )}
            {currency === "INR" && (
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                ≈ {format(Number(formData.purchaseCost || 0))}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Purchase Date *
            </label>
            <input
              type="date"
              required
              value={formData.purchaseDate || ""}
              onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Warranty Expires
            </label>
            <input
              type="date"
              value={formData.warrantyExpires || ""}
              onChange={(e) => setFormData({ ...formData, warrantyExpires: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Vendor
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
              Department
            </label>
            <select
              value={formData.departmentId || ""}
              onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="">-- None / General IT --</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Physical Location
            </label>
            <input
              type="text"
              placeholder="e.g. Storage Locker A"
              value={formData.location || ""}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes / Configuration Details
          </label>
          <textarea
            rows={2}
            placeholder="Optional hardware specifications, accessories, or tracking notes"
            value={formData.notes || ""}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>{isEdit ? "Update Asset" : "Create Asset"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 2. ASSIGN ASSET MODAL
// ============================================================================
interface AssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: any | null;
  users: UserOptionItem[];
}

export function AssignAssetModal({ isOpen, onClose, asset, users }: AssignModalProps) {
  const [selectedUserId, setSelectedUserId] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (!asset) return null;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      setError("Please select an employee to assign this asset to.");
      return;
    }
    setLoading(true);
    setError(null);

    const res = await assignAsset(asset.id, selectedUserId, notes);
    if (!res.success) {
      setError(res.error || "Failed to assign asset");
      toast({
        title: "Assignment Failed",
        description: res.error || "Failed to assign asset",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Asset Assigned",
        description: `Asset ${asset.assetTag} assigned successfully.`,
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
      title={`Assign Asset: ${asset.assetTag}`}
      description={`Assign ${asset.model} to a team member. This updates the status to ASSIGNED and records an audit log.`}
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
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email}) {u.departmentName ? `• ${u.departmentName}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Assignment Notes / Condition
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Issued with power adapter & protective sleeve. Handed over in office."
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
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>Confirm Assignment</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 3. RETURN ASSET MODAL
// ============================================================================
interface ReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: any | null;
}

export function ReturnAssetModal({ isOpen, onClose, asset }: ReturnModalProps) {
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (!asset) return null;

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await returnAsset(asset.id, notes);
    if (!res.success) {
      setError(res.error || "Failed to return asset");
      toast({
        title: "Return Failed",
        description: res.error || "Failed to return asset",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Asset Returned",
        description: `Asset ${asset.assetTag} successfully returned to storage.`,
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
      title={`Return Asset: ${asset.assetTag}`}
      description={`Currently deployed to ${asset.assignedTo?.name || "an employee"}. Returning will clear the assignee, set status to IN_STORAGE, and write an audit log.`}
    >
      <form onSubmit={handleReturn} className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
          <strong>Device:</strong> {asset.model} ({asset.serialNumber})
          <br />
          <strong>Assignee:</strong> {asset.assignedTo?.name} ({asset.assignedTo?.email})
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Return Inspection &amp; Condition Notes
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Device returned in excellent condition. Factory reset performed, placed in storage locker."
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
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>Return to Storage</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 4. MANUAL STATUS CHANGE MODAL
// ============================================================================
interface StatusChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: any | null;
}

export function StatusChangeModal({ isOpen, onClose, asset }: StatusChangeModalProps) {
  const [newStatus, setNewStatus] = useState<AssetStatus>(asset?.status || AssetStatus.IN_MAINTENANCE);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDestructive, setConfirmDestructive] = useState(false);
  const { toast } = useToast();

  if (!asset) return null;

  const isDestructive =
    newStatus === AssetStatus.RETIRED || newStatus === AssetStatus.DISPOSED;

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDestructive && !confirmDestructive) {
      setError("Please confirm the decommissioning checkbox before proceeding.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await changeAssetStatus(asset.id, newStatus, notes);
    if (!res.success) {
      setError(res.error || "Failed to update asset status");
      toast({
        title: "Status Update Failed",
        description: res.error || "Failed to update asset status",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Status Updated",
        description: `Asset ${asset.assetTag} moved to ${newStatus}.`,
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
      title={`Update Status: ${asset.assetTag}`}
      description="Manually transition the lifecycle status of this hardware asset (e.g. In Maintenance, Retired)."
    >
      <form onSubmit={handleStatusChange} className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Target Status *
          </label>
          <select
            value={newStatus}
            onChange={(e) => {
              setNewStatus(e.target.value as AssetStatus);
              setConfirmDestructive(false);
            }}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value={AssetStatus.IN_STORAGE}>IN STORAGE (Available)</option>
            <option value={AssetStatus.IN_MAINTENANCE}>IN MAINTENANCE (Lab / Diagnostics)</option>
            <option value={AssetStatus.RETIRED}>RETIRED (End of Life)</option>
            <option value={AssetStatus.DISPOSED}>DISPOSED (Recycled / Scrapped)</option>
            <option value={AssetStatus.MISSING}>MISSING (Lost / Unaccounted)</option>
          </select>
        </div>

        {isDestructive && (
          <div className="p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl space-y-2 text-xs text-red-900 dark:text-red-200">
            <p className="font-bold flex items-center gap-1.5 text-red-700 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Confirm Destructive Decommissioning</span>
            </p>
            <p className="text-[11px] leading-relaxed">
              Transitioning to <strong>{newStatus}</strong> permanently retires this asset from active inventory rotation.
            </p>
            <label className="flex items-center gap-2 cursor-pointer font-semibold pt-1">
              <input
                type="checkbox"
                checked={confirmDestructive}
                onChange={(e) => setConfirmDestructive(e.target.checked)}
                className="rounded border-red-400 text-red-600 focus:ring-red-500"
              />
              <span>I confirm decommissioning this device ({asset.assetTag})</span>
            </label>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Reason / Context Notes
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Sent to Apple Genius Bar for screen replacement; or decommissioned after 4-year cycle."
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
            disabled={loading || (isDestructive && !confirmDestructive)}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 ${
              isDestructive ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>{isDestructive ? "Confirm Decommission" : "Update Status"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 5. DELETE ASSET CONFIRM MODAL
// ============================================================================
interface DeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: any | null;
}

export function DeleteAssetModal({ isOpen, onClose, asset }: DeleteModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (!asset) return null;

  const isAssigned = asset.status === "ASSIGNED" || !!asset.assignedToId;

  const handleDelete = async () => {
    setLoading(true);
    setError(null);

    const res = await deleteAsset(asset.id);
    if (!res.success) {
      setError(res.error || "Failed to delete asset");
      toast({
        title: "Delete Failed",
        description: res.error || "Failed to delete asset",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Asset Deleted",
        description: `Asset ${asset.assetTag} was permanently deleted.`,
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
      title="Confirm Asset Deletion"
      description="This action is permanent and will remove this device and associated maintenance history from the database."
    >
      <div className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl space-y-2 text-sm">
          <p className="font-semibold text-red-900 dark:text-red-200">
            Are you sure you want to delete this asset?
          </p>
          <div className="text-xs text-red-700 dark:text-red-300 font-mono space-y-0.5">
            <div>Tag: {asset.assetTag}</div>
            <div>Model: {asset.model}</div>
            <div>Serial: {asset.serialNumber}</div>
          </div>
        </div>

        {isAssigned && (
          <div className="p-3 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Cannot delete an assigned asset. Please return the asset to storage before deleting.</span>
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
            disabled={loading || isAssigned}
            className="px-4 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            <span>Permanently Delete</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
