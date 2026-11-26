"use client";

import * as React from "react";
import Papa from "papaparse";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { assetFormSchema, AssetFormValues } from "@/lib/validations/asset";
import { importAssets } from "@/actions/assets";
import { AssetStatus, AssetType } from "@prisma/client";
import { useToast } from "@/components/ui/toast";
import {
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Loader2,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";

interface AssetImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingAssets: { assetTag: string; serialNumber: string }[];
  vendors: { id: string; name: string }[];
  departments: { id: string; name: string }[];
}

interface ParsedRowResult {
  rowNumber: number;
  data: AssetFormValues;
  status: "VALID" | "DUPLICATE" | "ERROR";
  duplicateReason?: string;
  errors?: string[];
  raw: Record<string, any>;
}

export function AssetImportModal({
  isOpen,
  onClose,
  existingAssets,
  vendors,
  departments,
}: AssetImportModalProps) {
  const { toast } = useToast();
  const [file, setFile] = React.useState<File | null>(null);
  const [isParsing, setIsParsing] = React.useState(false);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [rows, setRows] = React.useState<ParsedRowResult[]>([]);
  const [isConfirming, setIsConfirming] = React.useState(false);
  const [isImporting, setIsImporting] = React.useState(false);
  const [importResult, setImportResult] = React.useState<{
    imported: number;
    skippedDuplicates: number;
    invalid: { row: number; errors: string[] }[];
    importedCount?: number;
    skippedCount?: number;
  } | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);

  // Reset state when modal is closed/opened
  React.useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setIsParsing(false);
      setParseError(null);
      setRows([]);
      setIsConfirming(false);
      setIsImporting(false);
      setImportResult(null);
      setServerError(null);
    }
  }, [isOpen]);

  // Download sample CSV template
  const handleDownloadTemplate = () => {
    const csvContent =
      "assetTag,serialNumber,model,type,status,purchaseCost,purchaseDate,warrantyExpires,location,department,vendor,notes\n" +
      "ASSET-LAP-101,SN-DELL-8821,Dell Latitude 5540,LAPTOP,IN_STORAGE,1250,2024-03-15,2027-03-15,HQ IT Storage,Engineering,Dell Technologies,Q1 Engineering Batch\n" +
      "ASSET-MON-102,SN-LG-9942,LG UltraFine 27,MONITOR,IN_STORAGE,450,2024-04-01,2026-04-01,HQ IT Storage,Design,LG Electronics,Design Workstation Screen\n" +
      "ASSET-SRV-103,SN-HPE-3301,HPE ProLiant DL380,SERVER,IN_STORAGE,4800,2024-01-10,2027-01-10,Server Room B,IT & Infrastructure,HPE,Primary DB Replica\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "hardware_assets_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handle file selection and parsing
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setIsParsing(true);
    setParseError(null);
    setServerError(null);
    setImportResult(null);
    setIsConfirming(false);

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

        if (results.data.length > 500) {
          setParseError("Cannot import more than 500 rows at a time.");
          return;
        }

        // Process rows
        const dbTags = new Set(existingAssets.map((a) => a.assetTag.toLowerCase().trim()));
        const dbSerials = new Set(existingAssets.map((a) => a.serialNumber.toLowerCase().trim()));
        const batchTags = new Set<string>();
        const batchSerials = new Set<string>();

        const evaluatedRows: ParsedRowResult[] = [];

        results.data.forEach((rawRow, idx) => {
          const rowNumber = idx + 1;

          // Header variations
          const rawTag = rawRow.assetTag || rawRow["Asset Tag"] || rawRow["Tag"] || "";
          const rawSerial = rawRow.serialNumber || rawRow["Serial Number"] || rawRow["Serial"] || "";
          const rawModel = rawRow.model || rawRow["Model"] || rawRow["Model Name"] || "";
          const rawType = (rawRow.type || rawRow["Type"] || "LAPTOP").toUpperCase().trim();
          const rawStatus = (rawRow.status || rawRow["Status"] || "IN_STORAGE").toUpperCase().trim();
          const rawCostStr = String(rawRow.purchaseCost || rawRow["Purchase Cost"] || rawRow["Cost"] || "0");
          const cleanedCost = parseFloat(rawCostStr.replace(/[^0-9.-]/g, "")) || 0;
          const rawPurchaseDate = rawRow.purchaseDate || rawRow["Purchase Date"] || "";
          const rawWarranty = rawRow.warrantyExpires || rawRow["Warranty Expires"] || rawRow["Warranty"] || "";
          const rawLocation = rawRow.location || rawRow["Location"] || "HQ IT Storage";
          const rawNotes = rawRow.notes || rawRow["Notes"] || "";

          // Resolve Department
          const rawDept = (rawRow.department || rawRow.departmentId || rawRow["Department"] || "").trim().toLowerCase();
          let matchedDeptId: string | undefined = undefined;
          if (rawDept) {
            const foundDept = departments.find(
              (d) =>
                d.id.toLowerCase() === rawDept ||
                d.name.toLowerCase() === rawDept
            );
            if (foundDept) matchedDeptId = foundDept.id;
          }

          // Resolve Vendor
          const rawVendor = (rawRow.vendor || rawRow.vendorId || rawRow["Vendor"] || "").trim().toLowerCase();
          let matchedVendorId: string | undefined = undefined;
          if (rawVendor) {
            const foundVendor = vendors.find(
              (v) =>
                v.id.toLowerCase() === rawVendor ||
                v.name.toLowerCase() === rawVendor
            );
            if (foundVendor) matchedVendorId = foundVendor.id;
          }

          // Build candidate object
          const candidateData: any = {
            assetTag: rawTag.trim(),
            serialNumber: rawSerial.trim(),
            model: rawModel.trim(),
            type: rawType as AssetType,
            status: rawStatus as AssetStatus,
            purchaseCost: cleanedCost,
            purchaseDate: rawPurchaseDate.trim(),
            warrantyExpires: rawWarranty.trim() || undefined,
            location: rawLocation.trim() || "HQ IT Storage",
            departmentId: matchedDeptId,
            vendorId: matchedVendorId,
            notes: rawNotes.trim() || undefined,
          };

          // 1. Check duplicate conditions
          const tagLower = candidateData.assetTag.toLowerCase();
          const serialLower = candidateData.serialNumber.toLowerCase();

          let isDuplicate = false;
          let duplicateReason = "";

          if (dbTags.has(tagLower)) {
            isDuplicate = true;
            duplicateReason = `Asset Tag "${candidateData.assetTag}" already exists in system`;
          } else if (dbSerials.has(serialLower)) {
            isDuplicate = true;
            duplicateReason = `Serial Number "${candidateData.serialNumber}" already exists in system`;
          } else if (batchTags.has(tagLower)) {
            isDuplicate = true;
            duplicateReason = `Duplicate Asset Tag "${candidateData.assetTag}" in this CSV`;
          } else if (batchSerials.has(serialLower)) {
            isDuplicate = true;
            duplicateReason = `Duplicate Serial Number "${candidateData.serialNumber}" in this CSV`;
          }

          if (!isDuplicate && tagLower) batchTags.add(tagLower);
          if (!isDuplicate && serialLower) batchSerials.add(serialLower);

          // 2. Validate with Zod schema
          const validationResult = assetFormSchema.safeParse(candidateData);
          const errors: string[] = [];

          if (!validationResult.success) {
            validationResult.error.issues.forEach((issue) => {
              errors.push(`${issue.path.join(".")}: ${issue.message}`);
            });
          }

          // Disallow ASSIGNED without assignee
          if (candidateData.status === AssetStatus.ASSIGNED) {
            errors.push("Status cannot be ASSIGNED without an assignee. Use IN_STORAGE.");
          }

          // Determine row status
          let rowStatus: "VALID" | "DUPLICATE" | "ERROR" = "VALID";
          if (isDuplicate) {
            rowStatus = "DUPLICATE";
          } else if (errors.length > 0) {
            rowStatus = "ERROR";
          }

          evaluatedRows.push({
            rowNumber,
            data: candidateData,
            status: rowStatus,
            duplicateReason: isDuplicate ? duplicateReason : undefined,
            errors: errors.length > 0 ? errors : undefined,
            raw: rawRow,
          });
        });

        setRows(evaluatedRows);
      },
      error: (err) => {
        setIsParsing(false);
        setParseError(`CSV Parsing error: ${err.message}`);
      },
    });
  };

  const validRows = rows.filter((r) => r.status === "VALID");
  const duplicateRows = rows.filter((r) => r.status === "DUPLICATE");
  const errorRows = rows.filter((r) => r.status === "ERROR");

  // Execute import
  const handleConfirmImport = async () => {
    if (rows.length === 0) return;

    try {
      setIsImporting(true);
      setServerError(null);

      const payload = rows.map((r) => r.data);
      const res = await importAssets(payload);

      if (!res.success) {
        setServerError(res.error || "Failed to import assets.");
        toast({
          title: "Import Failed",
          description: res.error || "Failed to import assets.",
          variant: "destructive",
        });
        setIsImporting(false);
      } else {
        const imported = res.data?.imported ?? res.data?.importedCount ?? 0;
        const skipped = res.data?.skippedDuplicates ?? res.data?.skippedCount ?? 0;
        toast({
          title: "Assets Imported",
          description: `Successfully imported ${imported} assets (${skipped} skipped).`,
          variant: "success",
        });
        setIsImporting(false);
        setIsConfirming(false);
        setImportResult(
          res.data ?? {
            imported: 0,
            skippedDuplicates: 0,
            invalid: [],
          }
        );
      }
    } catch (err: any) {
      setServerError(err.message || "An unexpected error occurred during import.");
      toast({
        title: "Import Error",
        description: err.message || "An unexpected error occurred during import.",
        variant: "destructive",
      });
      setIsImporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Import Hardware Assets from CSV"
      description="Bulk import assets into the inventory using a standard CSV file. Duplicate tags and serial numbers will be skipped automatically."
      className="max-w-4xl w-full"
    >
      <div className="space-y-6">
        {/* Step 1: Upload and Template Actions */}
        {!importResult && !isConfirming && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                CSV Template
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Costs in the CSV must be in USD. Download the standard template with headers and example data.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Download className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>Download CSV Template</span>
            </button>
          </div>
        )}

        {/* Step 2: File Selector (when no rows or reset) */}
        {!importResult && !isConfirming && rows.length === 0 && (
          <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center hover:border-blue-500 transition-colors">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              disabled={isParsing}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            />
            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-full text-blue-600 dark:text-blue-400">
                {isParsing ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Upload className="h-6 w-6" />
                )}
              </div>
              <div>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {isParsing ? "Parsing CSV in browser..." : "Click or drag & drop CSV file to upload"}
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Supports comma-separated .csv files up to 10MB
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

        {/* Step 3: Preview Table & Metrics */}
        {!importResult && !isConfirming && rows.length > 0 && (
          <div className="space-y-4">
            {file && (
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1.5">
                <span>Loaded file:</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {file.name}
                </span>
              </div>
            )}
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Rows</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white">{rows.length}</div>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center">
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Ready to Import</div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{validRows.length}</div>
              </div>
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center">
                <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">Duplicates (Skip)</div>
                <div className="text-lg font-bold text-amber-700 dark:text-amber-300">{duplicateRows.length}</div>
              </div>
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-center">
                <div className="text-xs font-semibold text-red-600 dark:text-red-400">Errors (Invalid)</div>
                <div className="text-lg font-bold text-red-700 dark:text-red-300">{errorRows.length}</div>
              </div>
            </div>

            {/* Table Preview */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase sticky top-0 font-semibold">
                    <tr>
                      <th className="px-3 py-2.5">Row</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Asset Tag</th>
                      <th className="px-3 py-2.5">Serial Number</th>
                      <th className="px-3 py-2.5">Model</th>
                      <th className="px-3 py-2.5">Type</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Cost (USD)</th>
                      <th className="px-3 py-2.5">Details / Errors</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.map((row) => {
                      const isErr = row.status === "ERROR";
                      const isDup = row.status === "DUPLICATE";

                      return (
                        <tr
                          key={row.rowNumber}
                          className={
                            isErr
                              ? "bg-red-500/10 dark:bg-red-950/30 text-red-900 dark:text-red-200"
                              : isDup
                              ? "bg-amber-500/10 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                          }
                        >
                          <td className="px-3 py-2 font-mono">{row.rowNumber}</td>
                          <td className="px-3 py-2">
                            {row.status === "VALID" && (
                              <Badge variant="success" className="text-[10px]">Ready</Badge>
                            )}
                            {row.status === "DUPLICATE" && (
                              <Badge variant="warning" className="text-[10px]">Duplicate</Badge>
                            )}
                            {row.status === "ERROR" && (
                              <Badge variant="destructive" className="text-[10px]">Invalid</Badge>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono font-medium">{row.data.assetTag || "—"}</td>
                          <td className="px-3 py-2 font-mono">{row.data.serialNumber || "—"}</td>
                          <td className="px-3 py-2 font-medium">{row.data.model || "—"}</td>
                          <td className="px-3 py-2">{row.data.type}</td>
                          <td className="px-3 py-2">{row.data.status}</td>
                          <td className="px-3 py-2 font-mono">${row.data.purchaseCost}</td>
                          <td className="px-3 py-2">
                            {isDup && (
                              <span className="text-amber-700 dark:text-amber-400 font-medium">
                                {row.duplicateReason}
                              </span>
                            )}
                            {isErr && (
                              <span className="text-red-600 dark:text-red-400 font-medium">
                                {row.errors?.join("; ")}
                              </span>
                            )}
                            {!isDup && !isErr && (
                              <span className="text-slate-400">Validated</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Controls */}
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
                disabled={validRows.length === 0}
                onClick={() => setIsConfirming(true)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Proceed to Confirmation</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Confirmation Step */}
        {!importResult && isConfirming && (
          <div className="space-y-4 p-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/20">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Confirm Bulk Asset Import
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Please review the final numbers before committing to the database:
                </p>
                <ul className="text-xs text-slate-600 dark:text-slate-300 list-disc list-inside space-y-1 pt-1">
                  <li>
                    <strong className="text-emerald-600 dark:text-emerald-400">{validRows.length} new hardware assets</strong> will be inserted in a single atomic transaction.
                  </li>
                  {duplicateRows.length > 0 && (
                    <li>
                      <strong className="text-amber-600 dark:text-amber-400">{duplicateRows.length} duplicates</strong> will be skipped automatically.
                    </li>
                  )}
                  {errorRows.length > 0 && (
                    <li>
                      <strong className="text-red-600 dark:text-red-400">{errorRows.length} invalid rows</strong> with validation errors will be ignored.
                    </li>
                  )}
                  <li>A single AuditLog entry will be written with all batch details.</li>
                </ul>
              </div>
            </div>

            {serverError && (
              <div className="p-3 rounded-lg bg-red-100 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-xs">
                {serverError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isImporting}
                onClick={() => setIsConfirming(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors"
              >
                Back to Preview
              </button>
              <button
                type="button"
                disabled={isImporting || validRows.length === 0}
                onClick={handleConfirmImport}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Importing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm Import ({validRows.length} Assets)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Success Result Screen */}
        {importResult && (
          <div className="space-y-4 p-6 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 text-center">
            <div className="inline-flex p-3 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 mb-1">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Import Completed Successfully!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Created <strong className="text-emerald-600 dark:text-emerald-400">{importResult.imported ?? importResult.importedCount ?? 0}</strong> new hardware assets.
                {(importResult.skippedDuplicates ?? importResult.skippedCount ?? 0) > 0 && (
                  <span> Skipped <strong className="text-amber-600 dark:text-amber-400">{importResult.skippedDuplicates ?? importResult.skippedCount ?? 0}</strong> duplicate records.</span>
                )}
              </p>
            </div>

            {/* Show invalid rows and reasons in the import modal */}
            {importResult.invalid && importResult.invalid.length > 0 && (
              <div className="mt-4 p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-left space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-red-800 dark:text-red-300">
                  <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                  <span>Invalid Rows Skipped ({importResult.invalid.length})</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  The following rows failed validation and were not imported:
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1.5 p-2 bg-white dark:bg-slate-900 rounded-lg border border-red-200 dark:border-red-900">
                  {importResult.invalid.map((item, idx) => (
                    <div key={idx} className="text-xs flex items-start gap-2">
                      <span className="font-mono font-bold text-red-600 dark:text-red-400 shrink-0">
                        Row {item.row}:
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {item.errors.join(", ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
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
