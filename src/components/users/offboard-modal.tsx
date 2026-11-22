"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { deactivateAndOffboardEmployee } from "@/actions/users";
import { useToast } from "@/components/ui/toast";
import {
  AlertTriangle,
  CheckCircle2,
  Laptop,
  KeyRound,
  Loader2,
  ShieldAlert,
  UserX,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface HardwareItem {
  id: string;
  assetTag: string;
  model: string;
  type?: string;
  serialNumber?: string;
}

interface SeatItem {
  id: string;
  license: {
    id: string;
    name: string;
  };
}

interface OffboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    id: string;
    name: string;
    email: string;
    isActive?: boolean;
    jobTitle?: string | null;
    department?: { name: string } | null;
  };
  hardwareAssets: HardwareItem[];
  licenseSeats: SeatItem[];
  onCompleted?: () => void;
}

export function OffboardModal({
  isOpen,
  onClose,
  user,
  hardwareAssets,
  licenseSeats,
  onCompleted,
}: OffboardModalProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [notes, setNotes] = useState(
    "Employee offboarding - all hardware returned to IT custody and SaaS access revoked."
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState<{
    userName: string;
    returnedAssetsCount: number;
    revokedSeatsCount: number;
  } | null>(null);

  const totalReclaims = hardwareAssets.length + licenseSeats.length;

  const handleConfirmOffboarding = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await deactivateAndOffboardEmployee(user.id, notes);
      if (!res.success) {
        setErrorMessage(res.error || "Failed to offboard employee.");
        toast({
          title: "Offboarding Failed",
          description: res.error || "Failed to offboard employee.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      toast({
        title: "Offboarding Complete",
        description: `Successfully reclaimed ${res.data?.returnedAssetsCount || 0} assets and revoked ${res.data?.revokedSeatsCount || 0} seats for ${user.name}.`,
        variant: "success",
      });

      if (res.data) {
        setResultSummary(res.data);
      }
      if (onCompleted) {
        onCompleted();
      }
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred.");
      toast({
        title: "Offboarding Error",
        description: err.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalClose = () => {
    if (resultSummary) {
      setResultSummary(null);
    }
    setErrorMessage(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title="Employee Offboarding & Asset Reclaim"
      description="Atomic deactivation: returns all hardware and revokes all SaaS licenses in one transaction."
      className="max-w-2xl"
    >
      {resultSummary ? (
        <div className="space-y-5 py-2">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="font-bold text-base">Offboarding Successfully Completed</h4>
              <p className="text-sm">
                All IT assets and software licenses for{" "}
                <span className="font-semibold">{resultSummary.userName}</span> have been
                reclaimed and updated in Supabase.
              </p>
              <div className="flex flex-wrap gap-2 pt-2 text-xs font-medium">
                <span className="px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200">
                  {resultSummary.returnedAssetsCount} Hardware Assets Returned to Storage
                </span>
                <span className="px-2.5 py-1 rounded-md bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200">
                  {resultSummary.revokedSeatsCount} SaaS License Seats Revoked
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                  AuditLog Entries Written
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleModalClose}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors shadow-sm text-sm"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Warning banner */}
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed space-y-1">
              <span className="font-semibold block text-sm">
                Initiating Full IT Custody Revocation for {user.name}
              </span>
              <p>
                This action executes a single atomic database transaction. All {hardwareAssets.length}{" "}
                assigned hardware assets will be returned to storage locker B, and all{" "}
                {licenseSeats.length} SaaS seat assignments will be deleted to free up organization capacity.
              </p>
            </div>
          </div>

          {/* User Profile summary */}
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm text-slate-900 dark:text-white">
                {user.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {user.email} &bull; {user.jobTitle || "Employee"} &bull;{" "}
                {user.department?.name || "General"}
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <UserX className="h-3.5 w-3.5 text-red-500" />
              <span>{totalReclaims} items to reclaim</span>
            </div>
          </div>

          {/* Hardware Assets Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Laptop className="h-3.5 w-3.5 text-blue-600" />
                Hardware Assets to Return ({hardwareAssets.length})
              </span>
              <span className="text-[11px] font-normal text-slate-500">
                Status &rarr; IN_STORAGE
              </span>
            </div>
            {hardwareAssets.length === 0 ? (
              <div className="p-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                No hardware assets currently assigned.
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto space-y-1.5 border border-slate-200 dark:border-slate-800 rounded-lg p-2 bg-white dark:bg-slate-950">
                {hardwareAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-slate-900 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                        {asset.assetTag}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {asset.model}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      SN: {asset.serialNumber || "N/A"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SaaS Licenses Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
                SaaS License Seats to Revoke ({licenseSeats.length})
              </span>
              <span className="text-[11px] font-normal text-slate-500">
                Frees up seat capacity
              </span>
            </div>
            {licenseSeats.length === 0 ? (
              <div className="p-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                No active SaaS license seats assigned.
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto space-y-1.5 border border-slate-200 dark:border-slate-800 rounded-lg p-2 bg-white dark:bg-slate-950">
                {licenseSeats.map((seat) => (
                  <div
                    key={seat.id}
                    className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-slate-900 text-xs"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {seat.license.name}
                    </span>
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400">
                      Revoke Seat
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Offboarding Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Audit Notes &amp; Return Reason
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Returned MacBook, power adapter, and security key. SaaS access terminated."
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Inactive user alert or Error Message */}
          {user.isActive === false && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>This employee account is already deactivated.</span>
            </div>
          )}
          {errorMessage && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 text-xs flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
              100% Atomic Transaction
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleModalClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmOffboarding}
                disabled={isSubmitting || user.isActive === false}
                className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors shadow-sm text-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Reclaiming IT Assets...
                  </>
                ) : (
                  <>
                    <UserX className="h-3.5 w-3.5" />
                    Deactivate &amp; Reclaim All Assets
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}