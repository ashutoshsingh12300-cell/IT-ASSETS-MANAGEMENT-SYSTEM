"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { vendorFormSchema } from "@/lib/validations/vendor";
import {
  createVendor,
  updateVendor,
  deleteVendor,
} from "@/actions/vendors";
import { useToast } from "@/components/ui/toast";
import { Loader2, AlertCircle, Store, Trash2 } from "lucide-react";

interface VendorItem {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
}

// ============================================================================
// 1. CREATE & EDIT VENDOR MODAL
// ============================================================================
interface VendorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendorToEdit?: VendorItem | null;
  onSuccess?: () => void;
}

export function VendorFormModal({
  isOpen,
  onClose,
  vendorToEdit,
  onSuccess,
}: VendorFormModalProps) {
  const isEdit = !!vendorToEdit;
  const { toast } = useToast();

  const [name, setName] = useState(vendorToEdit?.name || "");
  const [contactName, setContactName] = useState(vendorToEdit?.contactName || "");
  const [email, setEmail] = useState(vendorToEdit?.email || "");
  const [phone, setPhone] = useState(vendorToEdit?.phone || "");
  const [website, setWebsite] = useState(vendorToEdit?.website || "");
  const [address, setAddress] = useState(vendorToEdit?.address || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);

    const validation = vendorFormSchema.safeParse({
      name,
      contactName: contactName || null,
      email: email || null,
      phone: phone || null,
      website: website || null,
      address: address || null,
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
        description: "Please check your vendor form fields.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const parsed = validation.data;
      const res = isEdit && vendorToEdit
        ? await updateVendor(vendorToEdit.id, parsed)
        : await createVendor(parsed);

      if (!res.success) {
        setError(res.error || "Failed to save vendor.");
        toast({
          title: "Error Saving Vendor",
          description: res.error || "Failed to save vendor.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Success",
        description: isEdit
          ? `Vendor "${parsed.name}" updated successfully.`
          : `Vendor "${parsed.name}" created successfully.`,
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
      title={isEdit ? `Edit Vendor: ${vendorToEdit?.name}` : "Add New Supplier / Vendor"}
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Vendor Company Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Dell Enterprise Direct"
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Contact Representative
            </label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g. Sarah Jenkins"
              className={`w-full px-3 py-2 rounded-lg text-sm border ${
                fieldErrors.contactName
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.contactName && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.contactName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rep@vendor.com"
              className={`w-full px-3 py-2 rounded-lg text-sm border ${
                fieldErrors.email
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.email && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.email}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1-800-555-0199"
              className={`w-full px-3 py-2 rounded-lg text-sm border ${
                fieldErrors.phone
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.phone && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.phone}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Website URL
            </label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://vendor.com"
              className={`w-full px-3 py-2 rounded-lg text-sm border ${
                fieldErrors.website
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.website && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.website}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Physical Address / Headquarters
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. 1 Dell Way, Round Rock, TX"
            className={`w-full px-3 py-2 rounded-lg text-sm border ${
              fieldErrors.address
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
          />
          {fieldErrors.address && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.address}</p>
          )}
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
            <Store className="h-3.5 w-3.5" />
            <span>{isEdit ? "Update Vendor" : "Create Vendor"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 2. DELETE VENDOR MODAL
// ============================================================================
interface DeleteVendorModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendor: {
    id: string;
    name: string;
    assetCount: number;
    licenseCount: number;
  } | null;
  onSuccess?: () => void;
}

export function DeleteVendorModal({
  isOpen,
  onClose,
  vendor,
  onSuccess,
}: DeleteVendorModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (!vendor) return null;

  const totalReferences = vendor.assetCount + vendor.licenseCount;
  const isBlocked = totalReferences > 0;

  const handleDelete = async () => {
    if (isBlocked) return;
    setError(null);
    setLoading(true);

    try {
      const res = await deleteVendor(vendor.id);
      if (!res.success) {
        setError(res.error || "Failed to delete vendor.");
        toast({
          title: "Error Deleting Vendor",
          description: res.error || "Failed to delete vendor.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Vendor Deleted",
        description: `Vendor "${vendor.name}" was permanently deleted.`,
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
      title={`Delete Vendor: ${vendor.name}`}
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
            <p className="font-semibold text-sm">Cannot Delete Linked Vendor</p>
            <p>
              This vendor is currently linked to:
            </p>
            <ul className="list-disc list-inside space-y-1 font-mono text-[11px]">
              {vendor.assetCount > 0 && <li>{vendor.assetCount} hardware asset(s)</li>}
              {vendor.licenseCount > 0 && <li>{vendor.licenseCount} SaaS license(s)</li>}
            </ul>
            <p className="text-[11px] text-amber-700 dark:text-amber-400 pt-1">
              Please reassign these records to another vendor before deleting.
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to permanently delete vendor{" "}
            <span className="font-semibold text-slate-900 dark:text-white">{vendor.name}</span>?
            This action cannot be undone.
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
              <span>Delete Vendor</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
