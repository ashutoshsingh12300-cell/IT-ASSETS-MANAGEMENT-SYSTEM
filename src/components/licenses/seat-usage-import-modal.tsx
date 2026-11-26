"use client";

import * as React from "react";
import Papa from "papaparse";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { importSeatUsage } from "@/actions/licenses";
import { useToast } from "@/components/ui/toast";
import {
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Loader2,
  Clock,
  Mail,
} from "lucide-react";

interface SeatUsageImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  license: { id: string; name: string };
  activeSeats: { id: string; user: { email: string; name: string } }[];
}

interface ParsedUsageRow {
  rowNumber: number;
  email: string;
  lastUsedDate: string;
  status: "MATCHED" | "UNMATCHED" | "INVALID";
  error?: string;
  matchedUserName?: string;
}

export function SeatUsageImportModal({
  isOpen,
  onClose,
  license,
  activeSeats,
}: SeatUsageImportModalProps) {
  const { toast } = useToast();
  const [file, setFile] = React.useState<File | null>(null);
  const [isParsing, setIsParsing] = React.useState(false);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [rows, setRows] = React.useState<ParsedUsageRow[]>([]);
  const [isImporting, setIsImporting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{
    updatedCount: number;
    unmatchedEmails: string[];
    invalidCount?: number;
  } | null>(null);

  // Reset modal state on open/close
  React.useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setIsParsing(false);
      setParseError(null);
      setRows([]);
      setIsImporting(false);
      setServerError(null);
      setResult(null);
    }
  }, [isOpen]);

  // Download sample CSV template
  const handleDownloadTemplate = () => {
    // Pre-populate with up to 2 active seats if available, or sample emails
    const sampleEmails =
      activeSeats.length > 0
        ? activeSeats.slice(0, 2).map((s) => s.user.email)
        : ["alex.chen@company.com", "sarah.connor@company.com"];

    const todayStr = new Date().toISOString().split("T")[0];
    const csvContent =
      "userEmail,lastUsedDate\n" +
      `${sampleEmails[0] || "alex.chen@company.com"},${todayStr}\n` +
      `${sampleEmails[1] || "sarah.connor@company.com"},${todayStr}\n` +
      "external.partner@company.com,2026-11-15\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `seat_usage_${license.name.toLowerCase().replace(/[^a-z0-9]/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Parse CSV file using PapaParse
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setIsParsing(true);
    setParseError(null);
    setServerError(null);
    setResult(null);

    Papa.parse<Record<string, string>>(selectedFile, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        setIsParsing(false);
        if (results.errors && results.errors.length > 0 && results.data.length === 0) {
          setParseError(`Failed to parse CSV file: ${results.errors[0].message}`);
          return;
        }

        if (results.data.length === 0) {
          setParseError("The selected CSV file contains no data rows.");
          return;
        }

        if (results.data.length > 1000) {
          setParseError("Cannot import more than 1000 rows at a time.");
          return;
        }

        const activeEmailMap = new Map<string, string>();
        activeSeats.forEach((s) => {
          if (s.user?.email) {
            activeEmailMap.set(s.user.email.toLowerCase().trim(), s.user.name);
          }
        });

        const parsedRows: ParsedUsageRow[] = [];

        results.data.forEach((rawRow, idx) => {
          const rowNumber = idx + 1;

          // Header variants: userEmail, email, user_email, Email
          const rawEmail = (
            rawRow.userEmail ||
            rawRow.email ||
            rawRow["User Email"] ||
            rawRow["Email"] ||
            rawRow["user_email"] ||
            ""
          ).trim();

          // Header variants: lastUsedDate, date, last_used_date, lastUsedAt
          const rawDate = (
            rawRow.lastUsedDate ||
            rawRow.date ||
            rawRow["Last Used Date"] ||
            rawRow["Date"] ||
            rawRow["last_used_date"] ||
            rawRow["lastUsedAt"] ||
            ""
          ).trim();

          // Validate email
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          const isValidEmail = emailRegex.test(rawEmail);

          // Validate date
          const parsedDate = new Date(rawDate);
          const now = new Date();
          const isValidDate = rawDate.length > 0 && !isNaN(parsedDate.getTime());
          const isFutureDate = isValidDate && parsedDate > now;

          if (!isValidEmail || !isValidDate || isFutureDate) {
            const errs: string[] = [];
            if (!isValidEmail) errs.push("Invalid email format");
            if (!isValidDate) errs.push("Invalid date format (use YYYY-MM-DD)");
            if (isFutureDate) errs.push("Date cannot be in the future");
            parsedRows.push({
              rowNumber,
              email: rawEmail || "—",
              lastUsedDate: rawDate || "—",
              status: "INVALID",
              error: errs.join("; "),
            });
            return;
          }

          // Check if matches active seat
          const matchedName = activeEmailMap.get(rawEmail.toLowerCase());
          if (matchedName) {
            parsedRows.push({
              rowNumber,
              email: rawEmail,
              lastUsedDate: rawDate,
              status: "MATCHED",
              matchedUserName: matchedName,
            });
          } else {
            parsedRows.push({
              rowNumber,
              email: rawEmail,
              lastUsedDate: rawDate,
              status: "UNMATCHED",
            });
          }
        });

        setRows(parsedRows);
      },
      error: (err) => {
        setIsParsing(false);
        setParseError(`CSV parsing error: ${err.message}`);
      },
    });
  };

  const matchedRows = rows.filter((r) => r.status === "MATCHED");
  const unmatchedRows = rows.filter((r) => r.status === "UNMATCHED");
  const invalidRows = rows.filter((r) => r.status === "INVALID");
  const validRowsToSubmit = rows.filter((r) => r.status === "MATCHED" || r.status === "UNMATCHED");

  // Execute import
  const handleImportUsage = async () => {
    if (rows.length === 0) return;

    try {
      setIsImporting(true);
      setServerError(null);

      const payload = rows.map((r) => ({
        userEmail: r.email,
        lastUsedDate: r.lastUsedDate,
      }));

      const res = await importSeatUsage(license.id, payload);

      if (!res.success) {
        setServerError(res.error || "Failed to import seat usage.");
        toast({
          title: "Import Failed",
          description: res.error || "Failed to import seat usage.",
          variant: "destructive",
        });
        setIsImporting(false);
      } else {
        toast({
          title: "Usage Updated",
          description: `Successfully updated usage for ${res.data?.updatedCount ?? 0} seats.`,
          variant: "success",
        });
        setIsImporting(false);
        setResult(res.data ?? { updatedCount: 0, unmatchedEmails: [] });
      }
    } catch (err: any) {
      setServerError(err.message || "An unexpected error occurred.");
      toast({
        title: "Import Error",
        description: err.message || "An unexpected error occurred.",
        variant: "destructive",
      });
      setIsImporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Import Seat Usage for ${license.name}`}
      description="Upload a CSV with team member email addresses and last active usage dates to update active seats."
      className="max-w-3xl w-full"
    >
      <div className="space-y-6">
        {/* Template info bar */}
        {!result && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Usage CSV Format
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Requires columns <code className="font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded">userEmail</code> and <code className="font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded">lastUsedDate</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Download className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Download Usage Template</span>
            </button>
          </div>
        )}

        {/* File selector when no rows parsed */}
        {!result && rows.length === 0 && (
          <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center hover:border-indigo-500 transition-colors">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              disabled={isParsing}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            />
            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-full text-indigo-600 dark:text-indigo-400">
                {isParsing ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Upload className="h-6 w-6" />
                )}
              </div>
              <div>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {isParsing ? "Parsing CSV in browser..." : "Click or drag & drop usage CSV to upload"}
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Supports comma-separated .csv files
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Parsing Error */}
        {parseError && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Preview Screen */}
        {!result && rows.length > 0 && (
          <div className="space-y-4">
            {file && (
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1.5">
                <span>Loaded file:</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {file.name}
                </span>
              </div>
            )}
            {/* Metric counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Rows</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white">{rows.length}</div>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center">
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Matching Seats</div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{matchedRows.length}</div>
              </div>
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center">
                <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">Unmatched Emails</div>
                <div className="text-lg font-bold text-amber-700 dark:text-amber-300">{unmatchedRows.length}</div>
              </div>
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-center">
                <div className="text-xs font-semibold text-red-600 dark:text-red-400">Invalid Rows</div>
                <div className="text-lg font-bold text-red-700 dark:text-red-300">{invalidRows.length}</div>
              </div>
            </div>

            {/* Preview table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase sticky top-0 font-semibold">
                    <tr>
                      <th className="px-3 py-2.5">Row</th>
                      <th className="px-3 py-2.5">User Email</th>
                      <th className="px-3 py-2.5">Last Used Date</th>
                      <th className="px-3 py-2.5">Match Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={
                          row.status === "INVALID"
                            ? "bg-red-500/10 dark:bg-red-950/30"
                            : row.status === "UNMATCHED"
                            ? "bg-amber-500/10 dark:bg-amber-950/30"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }
                      >
                        <td className="px-3 py-2 font-mono">{row.rowNumber}</td>
                        <td className="px-3 py-2 font-medium">{row.email}</td>
                        <td className="px-3 py-2 font-mono">{row.lastUsedDate}</td>
                        <td className="px-3 py-2">
                          {row.status === "MATCHED" && (
                            <div className="flex items-center gap-1.5">
                              <Badge variant="success" className="text-[10px]">Active Seat</Badge>
                              <span className="text-slate-500 text-[11px]">({row.matchedUserName})</span>
                            </div>
                          )}
                          {row.status === "UNMATCHED" && (
                            <Badge variant="warning" className="text-[10px]">Unmatched</Badge>
                          )}
                          {row.status === "INVALID" && (
                            <span className="text-red-600 dark:text-red-400 font-medium">
                              {row.error}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Server Error Alert */}
            {serverError && (
              <div className="p-3 rounded-lg bg-red-100 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-xs">
                {serverError}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  setRows([]);
                  setFile(null);
                  setParseError(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Choose Different File</span>
              </button>

              <button
                type="button"
                disabled={isImporting || validRowsToSubmit.length === 0}
                onClick={handleImportUsage}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Updating Seats...</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4" />
                    <span>Import Usage ({matchedRows.length} Matching)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Result Screen */}
        {result && (
          <div className="space-y-4">
            <div className="p-5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 text-center">
              <div className="inline-flex p-3 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 mb-2">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Seat Usage Successfully Updated!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Updated last active usage date for <strong className="text-emerald-600 dark:text-emerald-400">{result.updatedCount}</strong> active seat(s).
              </p>
            </div>

            {/* Unmatched Emails List */}
            {result.unmatchedEmails.length > 0 && (
              <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Unmatched Emails ({result.unmatchedEmails.length})</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  The following email addresses do not have an active allocated seat for {license.name} and were not updated:
                </p>
                <div className="max-h-36 overflow-y-auto p-2 bg-white dark:bg-slate-900 rounded-lg border border-amber-200 dark:border-amber-900">
                  <ul className="text-xs space-y-1 font-mono text-slate-700 dark:text-slate-300">
                    {result.unmatchedEmails.map((email, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>{email}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Invalid Rows Notice */}
            {result.invalidCount !== undefined && result.invalidCount > 0 && (
              <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  <strong>{result.invalidCount} invalid row(s)</strong> (malformed email, invalid date, or future date) were rejected and skipped.
                </span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
