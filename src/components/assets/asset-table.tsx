"use client";

import * as React from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import { DataTable } from "@/components/ui/data-table";
import { AssetStatus, AssetType } from "@prisma/client";
import {
  AssetFormModal,
  AssignAssetModal,
  ReturnAssetModal,
  StatusChangeModal,
  DeleteAssetModal,
} from "@/components/assets/asset-modals";
import { AssetQrModal } from "@/components/assets/asset-qr-modal";
import { AssetImportModal } from "@/components/assets/asset-import-modal";
import { CsvColumn } from "@/lib/csv-export";
import { useCurrency } from "@/providers/currency-provider";
import {
  Plus,
  UserPlus,
  RotateCcw,
  SlidersHorizontal,
  Pencil,
  Trash2,
  QrCode,
  ExternalLink,
  Upload,
} from "lucide-react";

interface AssetTableProps {
  initialAssets: any[];
  vendors: { id: string; name: string }[];
  departments: { id: string; name: string }[];
  users: { id: string; name: string; email: string; departmentName?: string }[];
}

export function AssetTable({
  initialAssets,
  vendors,
  departments,
  users,
}: AssetTableProps) {
  // Modal States
  const [isFormModalOpen, setIsFormModalOpen] = React.useState(false);
  const [assetToEdit, setAssetToEdit] = React.useState<any | null>(null);

  const [isAssignModalOpen, setIsAssignModalOpen] = React.useState(false);
  const [assetToAssign, setAssetToAssign] = React.useState<any | null>(null);

  const [isReturnModalOpen, setIsReturnModalOpen] = React.useState(false);
  const [assetToReturn, setAssetToReturn] = React.useState<any | null>(null);

  const [isStatusModalOpen, setIsStatusModalOpen] = React.useState(false);
  const [assetForStatus, setAssetForStatus] = React.useState<any | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = React.useState(false);
  const [assetToDelete, setAssetToDelete] = React.useState<any | null>(null);

  const [isQrModalOpen, setIsQrModalOpen] = React.useState(false);
  const [assetForQr, setAssetForQr] = React.useState<any | null>(null);

  const [isImportModalOpen, setIsImportModalOpen] = React.useState(false);

  const { currency, format, convert } = useCurrency();

  const getStatusBadge = (status: AssetStatus) => {
    switch (status) {
      case AssetStatus.ASSIGNED:
        return <Badge variant="success">{formatEnumLabel(status)}</Badge>;
      case AssetStatus.IN_STORAGE:
        return <Badge variant="info">{formatEnumLabel(status)}</Badge>;
      case AssetStatus.IN_MAINTENANCE:
        return <Badge variant="warning">{formatEnumLabel(status)}</Badge>;
      case AssetStatus.RETIRED:
        return <Badge variant="destructive">{formatEnumLabel(status)}</Badge>;
      default:
        return <Badge variant="outline">{formatEnumLabel(status)}</Badge>;
    }
  };

  // TanStack Column Definitions: Merged columns per UI specifications
  const columns: ColumnDef<any>[] = React.useMemo(
    () => [
      // (a) 'Asset' = tag chip, model, and a small muted serial number plus type in one cell
      {
        id: "asset",
        accessorFn: (row) =>
          `${row.assetTag} ${row.model} ${row.serialNumber || ""} ${row.type}`,
        header: "Asset",
        meta: {
          className: "w-[28%] lg:w-[30%]",
        },
        cell: ({ row }) => {
          const asset = row.original;
          return (
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Link
                  href={`/assets/${asset.assetTag}`}
                  className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900 hover:underline inline-flex items-center gap-1 shrink-0"
                  title={`View details for ${asset.assetTag}`}
                >
                  <span>{asset.assetTag}</span>
                  <ExternalLink className="h-3 w-3 opacity-50" />
                </Link>
                <span
                  className="font-semibold text-slate-900 dark:text-white truncate text-sm"
                  title={asset.model}
                >
                  {asset.model}
                </span>
              </div>
              <div
                className="text-xs text-slate-400 font-mono truncate"
                title={`S/N: ${asset.serialNumber || "N/A"} • ${formatEnumLabel(asset.type)}`}
              >
                S/N: {asset.serialNumber || "N/A"} • {formatEnumLabel(asset.type)}
              </div>
            </div>
          );
        },
      },
      // (e) 'Status' as a single-line badge
      {
        accessorKey: "status",
        header: "Status",
        meta: {
          className: "w-[13%] lg:w-[10%]",
        },
        cell: ({ row }) => (
          <div className="whitespace-nowrap shrink-0">
            {getStatusBadge(row.original.status)}
          </div>
        ),
      },
      // (b) 'Assigned To' = name, then email and department muted beneath it
      {
        id: "assignedTo",
        accessorFn: (row) =>
          `${row.assignedTo?.name || "In Storage"} ${row.assignedTo?.email || ""} ${
            row.department?.name || ""
          }`,
        header: "Assigned To",
        meta: {
          className: "w-[24%] lg:w-[24%]",
        },
        cell: ({ row }) => {
          const assignedTo = row.original.assignedTo;
          const deptName = row.original.department?.name || "Corporate";
          if (assignedTo) {
            return (
              <div className="min-w-0 space-y-0.5">
                <div
                  className="font-medium text-slate-800 dark:text-slate-200 truncate text-sm"
                  title={assignedTo.name}
                >
                  {assignedTo.name}
                </div>
                <div
                  className="text-xs text-slate-400 truncate"
                  title={`${assignedTo.email} • ${deptName}`}
                >
                  {assignedTo.email} • {deptName}
                </div>
              </div>
            );
          }
          return (
            <div className="min-w-0 space-y-0.5">
              <span className="text-xs text-slate-400 italic">In Storage</span>
              <div className="text-xs text-slate-400 truncate" title={deptName}>
                {deptName}
              </div>
            </div>
          );
        },
      },
      // (c) 'Cost' right-aligned; hidden between 768 and 1023px
      {
        accessorKey: "purchaseCost",
        header: () => (
          <div className="text-right whitespace-nowrap">Cost ({currency})</div>
        ),
        meta: {
          className: "hidden lg:table-cell lg:w-[10%]",
          align: "right",
        },
        cell: ({ row }) => (
          <div
            className="text-right font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 truncate"
            title={format(Number(row.original.purchaseCost))}
          >
            {format(Number(row.original.purchaseCost))}
          </div>
        ),
      },
      // (d) 'Warranty' = status badge with the date beneath it
      {
        id: "warranty",
        header: "Warranty",
        meta: {
          className: "w-[15%] lg:w-[14%]",
        },
        cell: ({ row }) => {
          const asset = row.original;
          if (!asset.warrantyExpires) {
            return (
              <div className="space-y-0.5">
                <Badge variant="outline">No Warranty</Badge>
              </div>
            );
          }

          const now = new Date();
          const expiry = new Date(asset.warrantyExpires);
          const daysLeft = Math.ceil(
            (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          );
          const expiryDateStr = expiry.toLocaleDateString();

          return (
            <div className="space-y-0.5 min-w-0">
              <div>
                {daysLeft < 0 ? (
                  <Badge variant="destructive">Expired</Badge>
                ) : daysLeft <= 60 ? (
                  <Badge variant="warning">Expiring Soon</Badge>
                ) : (
                  <Badge variant="success">Active</Badge>
                )}
              </div>
              <div
                className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate"
                title={`Expires: ${expiryDateStr} ${
                  daysLeft >= 0 && daysLeft <= 60
                    ? `(${daysLeft}d left)`
                    : daysLeft < 0
                    ? `(${Math.abs(daysLeft)}d ago)`
                    : ""
                }`}
              >
                {expiryDateStr}
                {daysLeft >= 0 && daysLeft <= 60 && (
                  <span className="ml-1 text-amber-600 dark:text-amber-400 font-semibold">
                    ({daysLeft}d)
                  </span>
                )}
                {daysLeft < 0 && (
                  <span className="ml-1 text-rose-600 dark:text-rose-400 font-semibold">
                    ({Math.abs(daysLeft)}d ago)
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      // (f) 'Actions' in a fixed-width column of compact icon buttons with tooltips
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        meta: {
          className: "w-[20%] lg:w-[12%] px-1.5 lg:px-3",
          align: "right",
        },
        cell: ({ row }) => {
          const asset = row.original;
          return (
            <div className="flex items-center justify-end gap-0.5 lg:gap-1 shrink-0">
              {/* QR Code Button */}
              <button
                title="View Asset QR & Print Label"
                onClick={() => {
                  setAssetForQr(asset);
                  setIsQrModalOpen(true);
                }}
                className="p-1 lg:p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
              >
                <QrCode className="h-4 w-4" />
              </button>

              {/* Assign Action */}
              {asset.status !== AssetStatus.ASSIGNED && (
                <button
                  title="Assign to Employee"
                  onClick={() => {
                    setAssetToAssign(asset);
                    setIsAssignModalOpen(true);
                  }}
                  className="p-1 lg:p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-md transition-colors"
                >
                  <UserPlus className="h-4 w-4" />
                </button>
              )}

              {/* Return Action */}
              {asset.status === AssetStatus.ASSIGNED && (
                <button
                  title="Return to Storage"
                  onClick={() => {
                    setAssetToReturn(asset);
                    setIsReturnModalOpen(true);
                  }}
                  className="p-1 lg:p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-md transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}

              {/* Change Status Action */}
              <button
                title="Change Lifecycle Status"
                onClick={() => {
                  setAssetForStatus(asset);
                  setIsStatusModalOpen(true);
                }}
                className="p-1 lg:p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-md transition-colors"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>

              {/* Edit Action */}
              <button
                title="Edit Asset"
                onClick={() => {
                  setAssetToEdit(asset);
                  setIsFormModalOpen(true);
                }}
                className="p-1 lg:p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
              >
                <Pencil className="h-4 w-4" />
              </button>

              {/* Delete Action */}
              <button
                title="Delete Asset"
                onClick={() => {
                  setAssetToDelete(asset);
                  setIsDeleteModalOpen(true);
                }}
                className="p-1 lg:p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        },
      },
      // Hidden columns to support facet filtering without separate visible columns
      {
        id: "type",
        accessorFn: (row) => row.type,
        enableHiding: true,
      },
      {
        id: "department",
        accessorFn: (row) => row.department?.name || "Corporate",
        enableHiding: true,
      },
    ],
    [currency, format]
  );

  // Faceted Filter Options
  const filterOptions = React.useMemo(
    () => [
      {
        columnId: "status",
        label: "Status",
        options: Object.values(AssetStatus).map((s) => ({
          label: s.replace("_", " "),
          value: s,
        })),
      },
      {
        columnId: "type",
        label: "Type",
        options: Object.values(AssetType).map((t) => ({
          label: t,
          value: t,
        })),
      },
      {
        columnId: "department",
        label: "Department",
        options: departments.map((d) => ({
          label: d.name,
          value: d.name,
        })),
      },
    ],
    [departments]
  );

  // CSV Export Column Definitions for filtered rows
  const assetCsvColumns: CsvColumn<any>[] = React.useMemo(
    () => [
      { header: "Asset Tag", accessor: (a) => a.assetTag },
      { header: "Model", accessor: (a) => a.model },
      { header: "Type", accessor: (a) => a.type },
      { header: "Status", accessor: (a) => a.status },
      { header: "Serial Number", accessor: (a) => a.serialNumber || "" },
      { header: "Department", accessor: (a) => a.department?.name || "Unassigned" },
      {
        header: "Assigned To Name",
        accessor: (a) => a.assignedTo?.name || "Unassigned",
      },
      { header: "Assigned To Email", accessor: (a) => a.assignedTo?.email || "" },
      {
        header: "Assigned Date",
        accessor: (a) =>
          a.assignedDate ? new Date(a.assignedDate).toISOString().split("T")[0] : "",
      },
      {
        header: "Warranty Status",
        accessor: (a) => {
          if (!a.warrantyExpires) return "No Warranty";
          const now = new Date();
          const expiry = new Date(a.warrantyExpires);
          const daysLeft = Math.ceil(
            (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          );
          return daysLeft < 0 ? "Expired" : daysLeft <= 60 ? "Expiring soon" : "Active";
        },
      },
      {
        header: "Warranty Expires",
        accessor: (a) =>
          a.warrantyExpires ? new Date(a.warrantyExpires).toISOString().split("T")[0] : "",
      },
      { header: "Location", accessor: (a) => a.location || "" },
      {
        header: "Purchase Date",
        accessor: (a) =>
          a.purchaseDate ? new Date(a.purchaseDate).toISOString().split("T")[0] : "",
      },
      {
        header: `Purchase Cost (${currency})`,
        accessor: (a) => Math.round(convert(Number(a.purchaseCost || 0)) * 100) / 100,
      },
      { header: "Currency", accessor: () => currency },
      { header: "Vendor", accessor: (a) => a.vendor?.name || "" },
      { header: "Notes", accessor: (a) => a.notes || "" },
    ],
    [currency, convert]
  );

  // Stacked card renderer for mobile (< 768px): tag, model, status, assignee, actions
  const renderCard = (row: any) => {
    const asset = row.original;
    const deptName = asset.department?.name || "Corporate";
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3">
        {/* Top line: Tag Chip & Status Badge */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/assets/${asset.assetTag}`}
            className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-900 hover:underline inline-flex items-center gap-1 shrink-0"
            title={`View details for ${asset.assetTag}`}
          >
            <span>{asset.assetTag}</span>
            <ExternalLink className="h-3 w-3 opacity-50" />
          </Link>
          <div className="shrink-0">{getStatusBadge(asset.status)}</div>
        </div>

        {/* Device / Model & Serial Number */}
        <div>
          <div
            className="font-semibold text-slate-900 dark:text-white text-sm truncate"
            title={asset.model}
          >
            {asset.model}
          </div>
          <div
            className="text-xs text-slate-400 font-mono mt-0.5 truncate"
            title={`S/N: ${asset.serialNumber || "N/A"} • ${formatEnumLabel(asset.type)}`}
          >
            S/N: {asset.serialNumber || "N/A"} • {formatEnumLabel(asset.type)}
          </div>
        </div>

        {/* Assignee & Department */}
        <div className="text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800 truncate">
          <span className="text-slate-400 font-medium mr-1.5">Assigned to:</span>
          {asset.assignedTo ? (
            <span
              className="font-medium text-slate-800 dark:text-slate-200"
              title={`${asset.assignedTo.name} (${deptName})`}
            >
              {asset.assignedTo.name} ({deptName})
            </span>
          ) : (
            <span className="italic text-slate-400">In Storage ({deptName})</span>
          )}
        </div>

        {/* Actions */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-1">
          <button
            title="View Asset QR & Print Label"
            onClick={() => {
              setAssetForQr(asset);
              setIsQrModalOpen(true);
            }}
            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
          >
            <QrCode className="h-4 w-4" />
          </button>

          {asset.status !== AssetStatus.ASSIGNED ? (
            <button
              title="Assign to Employee"
              onClick={() => {
                setAssetToAssign(asset);
                setIsAssignModalOpen(true);
              }}
              className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-md transition-colors"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          ) : (
            <button
              title="Return to Storage"
              onClick={() => {
                setAssetToReturn(asset);
                setIsReturnModalOpen(true);
              }}
              className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-md transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}

          <button
            title="Change Lifecycle Status"
            onClick={() => {
              setAssetForStatus(asset);
              setIsStatusModalOpen(true);
            }}
            className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-md transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          <button
            title="Edit Asset"
            onClick={() => {
              setAssetToEdit(asset);
              setIsFormModalOpen(true);
            }}
            className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            title="Delete Asset"
            onClick={() => {
              setAssetToDelete(asset);
              setIsDeleteModalOpen(true);
            }}
            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 w-full">
      <DataTable
        columns={columns}
        data={initialAssets}
        searchPlaceholder="Search by tag, model, serial, employee, department..."
        filterOptions={filterOptions}
        exportCsvFileName="it-hardware-assets"
        csvColumns={assetCsvColumns}
        renderCard={renderCard}
        initialColumnVisibility={{ type: false, department: false }}
        extraHeaderActions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Upload className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              <span>Import CSV</span>
            </button>
            <button
              onClick={() => {
                setAssetToEdit(null);
                setIsFormModalOpen(true);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Add Asset</span>
            </button>
          </div>
        }
      />

      {/* Modals */}
      <AssetImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        existingAssets={initialAssets}
        vendors={vendors}
        departments={departments}
      />
      <AssetQrModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        asset={assetForQr}
      />

      <AssetFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        assetToEdit={assetToEdit}
        vendors={vendors}
        departments={departments}
      />

      <AssignAssetModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        asset={assetToAssign}
        users={users}
      />

      <ReturnAssetModal
        isOpen={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        asset={assetToReturn}
      />

      <StatusChangeModal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        asset={assetForStatus}
      />

      <DeleteAssetModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        asset={assetToDelete}
      />
    </div>
  );
}
