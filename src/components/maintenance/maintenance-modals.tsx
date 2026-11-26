"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { MaintenanceStatus, MaintenanceType } from "@prisma/client";
import {
  createMaintenanceTicket,
  reportIssueByEmployee,
  updateMaintenanceStatus,
} from "@/actions/maintenance";
import { useCurrency } from "@/providers/currency-provider";
import { useToast } from "@/components/ui/toast";
import { maintenanceFormSchema, employeeReportSchema } from "@/lib/validations/maintenance";
import { Loader2, AlertCircle, Wrench, ShieldAlert, CheckCircle2 } from "lucide-react";

interface AssetOption {
  id: string;
  assetTag: string;
  model: string;
}

interface UserOption {
  id: string;
  name: string;
  email: string;
}

// ============================================================================
// 1. LOG MAINTENANCE MODAL (Admin & IT Manager)
// ============================================================================
interface LogMaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: AssetOption[];
  itUsers: UserOption[];
  preselectedAssetId?: string;
  onSuccess?: () => void;
}

export function LogMaintenanceModal({
  isOpen,
  onClose,
  assets,
  itUsers,
  preselectedAssetId,
  onSuccess,
}: LogMaintenanceModalProps) {
  const { rate } = useCurrency();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const todayStr = new Date().toISOString().split("T")[0];

  const [assetId, setAssetId] = useState(preselectedAssetId || (assets[0]?.id ?? ""));
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<MaintenanceType>(MaintenanceType.REPAIR);
  const [costUSD, setCostUSD] = useState<string>("");
  const [startDate, setStartDate] = useState(todayStr);
  const [performedById, setPerformedById] = useState("");

  const numCost = parseFloat(costUSD) || 0;
  const inrPreview = numCost * rate;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    const ticketData = {
      assetId: preselectedAssetId || assetId,
      title,
      description,
      type,
      cost: numCost > 0 ? numCost : null,
      startDate,
      performedById: performedById || null,
    };

    const validation = maintenanceFormSchema.safeParse(ticketData);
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
        description: "Please check your maintenance ticket fields.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    const res = await createMaintenanceTicket(ticketData);

    if (!res.success) {
      setError(res.error || "Failed to create maintenance ticket");
      toast({
        title: "Ticket Error",
        description: res.error || "Failed to create maintenance ticket",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Ticket Created",
        description: `Maintenance ticket "${title}" successfully logged. Asset set to IN MAINTENANCE.`,
        variant: "success",
      });
      setLoading(false);
      setTitle("");
      setDescription("");
      setCostUSD("");
      onClose();
      if (onSuccess) onSuccess();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Log Hardware Maintenance"
      description="Record a diagnostic, repair, inspection, or upgrade ticket. The asset will be set to IN MAINTENANCE while keeping its custodian."
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Asset Selection (if not preselected) */}
        {!preselectedAssetId && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Hardware Asset <span className="text-red-500">*</span>
            </label>
            <select
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              required
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.assetTag} — {a.model}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Maintenance Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Battery replacement & diagnostics"
            className={`w-full text-xs rounded-lg border ${
              fieldErrors.title
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-300 dark:border-slate-700"
            } bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          {fieldErrors.title && (
            <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.title}</p>
          )}
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Description &amp; Problem Details <span className="text-red-500">*</span>
          </label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide technician instructions or failure details..."
            className={`w-full text-xs rounded-lg border ${
              fieldErrors.description
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-300 dark:border-slate-700"
            } bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          {fieldErrors.description && (
            <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.description}</p>
          )}
        </div>

        {/* Type & Start Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Maintenance Type <span className="text-red-500">*</span>
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as MaintenanceType)}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={MaintenanceType.REPAIR}>REPAIR</option>
              <option value={MaintenanceType.PREVENTATIVE}>PREVENTATIVE</option>
              <option value={MaintenanceType.UPGRADE}>UPGRADE</option>
              <option value={MaintenanceType.INSPECTION}>INSPECTION</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Start Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={`w-full text-xs rounded-lg border ${
                fieldErrors.startDate
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-300 dark:border-slate-700"
              } bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
            {fieldErrors.startDate && (
              <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.startDate}</p>
            )}
          </div>
        </div>

        {/* Cost (USD) with INR Live Preview */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Estimated / Incurred Cost (USD)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">$</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={costUSD}
              onChange={(e) => setCostUSD(e.target.value)}
              placeholder="0.00"
              className={`w-full text-xs rounded-lg border ${
                fieldErrors.cost
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-300 dark:border-slate-700"
              } bg-white dark:bg-slate-900 pl-7 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono`}
            />
          </div>
          {fieldErrors.cost && (
            <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.cost}</p>
          )}
          {numCost > 0 && (
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <span>Live currency preview:</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400 font-mono">
                ≈ ₹{inrPreview.toLocaleString("en-IN", { maximumFractionDigits: 2 })} INR
              </span>
            </p>
          )}
        </div>

        {/* Performed By (IT Technician) */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Assigned Technician / IT Staff
          </label>
          <select
            value={performedById}
            onChange={(e) => setPerformedById(e.target.value)}
            className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Unassigned (External / General Queue) --</option>
            {itUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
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
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
            <span>Log Maintenance Ticket</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 2. EMPLOYEE REPORT ISSUE MODAL
// ============================================================================
interface ReportIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: {
    id: string;
    assetTag: string;
    model: string;
  };
  onSuccess?: () => void;
}

export function ReportIssueModal({
  isOpen,
  onClose,
  asset,
  onSuccess,
}: ReportIssueModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const type = MaintenanceType.REPAIR;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    const reportData = {
      assetId: asset.id,
      title,
      description,
      type,
    };

    const validation = employeeReportSchema.safeParse(reportData);
    if (!validation.success) {
      const errs: Record<string, string> = {};
      for (const issue of validation.error.issues) {
        const fieldName = String(issue.path[0]);
        if (!errs[fieldName]) errs[fieldName] = issue.message;
      }
      setFieldErrors(errs);
      setError("Please fix the highlighted problem details below.");
      toast({
        title: "Validation Error",
        description: "Please check your issue report fields.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    const res = await reportIssueByEmployee(reportData);

    if (!res.success) {
      setError(res.error || "Failed to submit issue report");
      toast({
        title: "Report Failed",
        description: res.error || "Failed to submit issue report",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Issue Reported",
        description: `Ticket reported for ${asset.assetTag}. IT will review and begin servicing.`,
        variant: "success",
      });
      setLoading(false);
      setTitle("");
      setDescription("");
      onClose();
      if (onSuccess) onSuccess();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Report Hardware Issue"
      description={`Submit a technical failure or service request for your assigned device (${asset.assetTag} - ${asset.model}).`}
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Submitting this report creates a <strong>SCHEDULED</strong> repair ticket. The device will move to <strong>IN MAINTENANCE</strong> once IT begins servicing it.
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Issue Summary <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Screen flickering or battery drains within 30 min"
            className={`w-full text-xs rounded-lg border ${
              fieldErrors.title
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-300 dark:border-slate-700"
            } bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          {fieldErrors.title && (
            <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.title}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Problem Description <span className="text-red-500">*</span>
          </label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe when the issue occurs and any symptoms noticed..."
            className={`w-full text-xs rounded-lg border ${
              fieldErrors.description
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-300 dark:border-slate-700"
            } bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          {fieldErrors.description && (
            <p className="text-xs text-red-500 font-medium mt-1">{fieldErrors.description}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Request Type
          </label>
          <div className="text-xs font-semibold px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            <span>REPAIR (Standard Hardware Service Request)</span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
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
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
            <span>Submit Ticket to IT</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 3. UPDATE TICKET STATUS MODAL (Admin & IT Manager)
// ============================================================================
interface UpdateStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: any | null;
  onSuccess?: () => void;
}

export function UpdateTicketStatusModal({
  isOpen,
  onClose,
  ticket,
  onSuccess,
}: UpdateStatusModalProps) {
  const { rate } = useCurrency();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const [status, setStatus] = useState<MaintenanceStatus>(
    ticket?.status || MaintenanceStatus.IN_PROGRESS
  );
  const [costUSD, setCostUSD] = useState<string>(ticket?.cost ? String(ticket.cost) : "");
  const [notes, setNotes] = useState("");

  const validTransitions: { value: MaintenanceStatus; label: string }[] =
    ticket?.status === MaintenanceStatus.SCHEDULED
      ? [
          { value: MaintenanceStatus.IN_PROGRESS, label: "IN PROGRESS (Start Diagnostics / Repair)" },
          { value: MaintenanceStatus.CANCELLED, label: "CANCELLED (Cancel Service Ticket)" },
        ]
      : ticket?.status === MaintenanceStatus.IN_PROGRESS
      ? [
          { value: MaintenanceStatus.COMPLETED, label: "COMPLETED (Resolved & Returned)" },
          { value: MaintenanceStatus.CANCELLED, label: "CANCELLED (Cancel Service Ticket)" },
        ]
      : [];

  const isFinal = validTransitions.length === 0;

  useEffect(() => {
    if (ticket) {
      if (ticket.status === MaintenanceStatus.SCHEDULED) {
        setStatus(MaintenanceStatus.IN_PROGRESS);
      } else if (ticket.status === MaintenanceStatus.IN_PROGRESS) {
        setStatus(MaintenanceStatus.COMPLETED);
      } else {
        setStatus(ticket.status);
      }
      setCostUSD(ticket.cost ? String(ticket.cost) : "");
      setNotes("");
      setError(null);
      setConfirmCancel(false);
    }
  }, [ticket, isOpen]);

  if (!ticket) return null;

  const numCost = parseFloat(costUSD) || 0;
  const inrPreview = numCost * rate;
  const isCancelled = status === MaintenanceStatus.CANCELLED;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCancelled && !confirmCancel) {
      setError("Please confirm cancellation by checking the confirmation box.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await updateMaintenanceStatus(
      ticket.id,
      status,
      numCost > 0 ? numCost : ticket.cost ? Number(ticket.cost) : null,
      notes || null
    );

    if (!res.success) {
      setError(res.error || "Failed to update ticket status");
      toast({
        title: "Update Failed",
        description: res.error || "Failed to update ticket status",
        variant: "destructive",
      });
      setLoading(false);
    } else {
      toast({
        title: "Ticket Updated",
        description: `Ticket status transitioned to ${status}.`,
        variant: "success",
      });
      setLoading(false);
      onClose();
      if (onSuccess) onSuccess();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update Maintenance Ticket"
      description={`Update status for ticket "${ticket.title}" (${ticket.asset?.assetTag}). Completing returns device to its custodian or storage.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        {error && (
          <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Current Info */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs space-y-1">
          <div className="flex justify-between font-mono">
            <span className="text-slate-500">Asset:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {ticket.asset?.assetTag} ({ticket.asset?.model})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Current Status:</span>
            <span className="font-semibold text-amber-600">{ticket.status}</span>
          </div>
        </div>

        {/* Status Selection / Final State Notice */}
        {isFinal ? (
          <div className="p-3 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-white">
              Ticket is in Final State ({ticket.status})
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Completed and Cancelled maintenance tickets are permanent and cannot be modified.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Valid Next Action <span className="text-red-500">*</span>
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as MaintenanceStatus);
                setConfirmCancel(false);
              }}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
            >
              {validTransitions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Cancellation Confirmation Prompt */}
        {isCancelled && (
          <div className="p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl space-y-2 text-xs text-red-900 dark:text-red-200">
            <p className="font-bold flex items-center gap-1.5 text-red-700 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Confirm Ticket Cancellation</span>
            </p>
            <p className="text-[11px] leading-relaxed">
              Cancelling this ticket closes it without recording hardware repairs or service completion.
            </p>
            <label className="flex items-center gap-2 cursor-pointer font-semibold pt-1">
              <input
                type="checkbox"
                checked={confirmCancel}
                onChange={(e) => setConfirmCancel(e.target.checked)}
                className="rounded border-red-400 text-red-600 focus:ring-red-500"
              />
              <span>I confirm cancellation of this service ticket</span>
            </label>
          </div>
        )}

        {/* Final Cost Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Final Repair / Incurred Cost (USD)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">$</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={costUSD}
              onChange={(e) => setCostUSD(e.target.value)}
              placeholder="0.00"
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-7 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>
          {numCost > 0 && (
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <span>Equivalent INR:</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400 font-mono">
                ≈ ₹{inrPreview.toLocaleString("en-IN", { maximumFractionDigits: 2 })} INR
              </span>
            </p>
          )}
        </div>

        {/* Resolution Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Resolution Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Cleaned fan, replaced battery, hardware diagnostics passed."
            className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Notice on completion */}
        {status === MaintenanceStatus.COMPLETED && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Marking as completed sets the completion timestamp and returns the device to{" "}
              {ticket.asset?.assignedToId ? "ASSIGNED (to current custodian)" : "IN STORAGE (Locker B)"}{" "}
              if no other open tickets remain.
            </span>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || isFinal || (isCancelled && !confirmCancel)}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 ${
              isCancelled ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
            <span>{isCancelled ? "Confirm Cancellation" : "Update Status"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
