"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Store,
  Search,
  Plus,
  Edit2,
  Trash2,
  Mail,
  Phone,
  ExternalLink,
  Laptop,
  KeyRound,
  MapPin,
  User,
} from "lucide-react";
import { VendorFormModal, DeleteVendorModal } from "./vendor-modals";

interface VendorRow {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  hardwareAssetsCount: number;
  saasLicensesCount: number;
}

interface VendorTableProps {
  vendors: VendorRow[];
}

export function VendorTable({ vendors }: VendorTableProps) {
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [vendorToEdit, setVendorToEdit] = useState<VendorRow | null>(null);
  const [vendorToDelete, setVendorToDelete] = useState<VendorRow | null>(null);

  // Filtered rows
  const filteredVendors = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return vendors;

    return vendors.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        (v.contactName && v.contactName.toLowerCase().includes(q)) ||
        (v.email && v.email.toLowerCase().includes(q)) ||
        (v.phone && v.phone.toLowerCase().includes(q))
    );
  }, [vendors, searchTerm]);

  // Overall metrics
  const totalHardwareLinked = vendors.reduce((acc, v) => acc + v.hardwareAssetsCount, 0);
  const totalLicensesLinked = vendors.reduce((acc, v) => acc + v.saasLicensesCount, 0);

  return (
    <div className="space-y-6">
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Registered Vendors</span>
            <Store className="h-4 w-4" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {vendors.length}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Supplied Hardware Assets</span>
            <Laptop className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {totalHardwareLinked}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">SaaS Vendors</span>
            <KeyRound className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {totalLicensesLinked}
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Add Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search vendors by company, contact, or email..."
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
          <span>Add Vendor</span>
        </button>
      </div>

      {/* Vendors Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden w-full">
        {/* Mobile Stacked Cards View (below 768px / < md) */}
        <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {filteredVendors.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-400">
              <Store className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                No vendors found
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {searchTerm
                  ? "No vendors match your search."
                  : "Click 'Add Vendor' to register hardware and software suppliers."}
              </p>
            </div>
          ) : (
            filteredVendors.map((vendor) => {
              const totalRefs = vendor.hardwareAssetsCount + vendor.saasLicensesCount;

              return (
                <div key={vendor.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-xs shrink-0 border border-slate-200 dark:border-slate-700">
                        {vendor.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white text-sm">
                          {vendor.name}
                        </div>
                        {vendor.address && (
                          <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate max-w-[200px]">{vendor.address}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setVendorToEdit(vendor)}
                        title="Edit Vendor"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setVendorToDelete(vendor)}
                        disabled={totalRefs > 0}
                        title={totalRefs > 0 ? "Cannot delete: Vendor has active records" : "Delete Vendor"}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          totalRefs > 0
                            ? "opacity-30 cursor-not-allowed border-slate-200 dark:border-slate-800 text-slate-400"
                            : "border-red-200 dark:border-red-900/40 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Contact</span>
                      <span className="text-slate-700 dark:text-slate-300 truncate block">
                        {vendor.contactName || "None"}
                      </span>
                      {vendor.email && (
                        <a href={`mailto:${vendor.email}`} className="text-blue-600 dark:text-blue-400 truncate block text-[11px]">
                          {vendor.email}
                        </a>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Links</span>
                      {vendor.website ? (
                        <a
                          href={vendor.website.startsWith("http") ? vendor.website : `https://${vendor.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 text-[11px]"
                        >
                          <span>Website</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400 text-[11px]">No site</span>
                      )}
                      {vendor.phone && (
                        <span className="text-slate-500 block text-[11px]">{vendor.phone}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300">
                      <Laptop className="h-3 w-3 text-blue-500" />
                      {vendor.hardwareAssetsCount} assets
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                      <KeyRound className="h-3 w-3 text-indigo-500" />
                      {vendor.saasLicensesCount} licenses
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
                <th className="w-[26%] lg:w-[26%] px-3 py-2.5 font-semibold">Vendor Company</th>
                <th className="w-[16%] lg:w-[16%] px-3 py-2.5 font-semibold">Contact Person</th>
                <th className="w-[22%] lg:w-[20%] px-3 py-2.5 font-semibold">Contact Info</th>
                <th className="hidden lg:table-cell lg:w-[14%] px-3 py-2.5 font-semibold">Website</th>
                <th className="w-[22%] lg:w-[12%] px-3 py-2.5 font-semibold">Linked Records</th>
                <th className="w-[14%] lg:w-[12%] px-3 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <Store className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300">
                      No vendors found
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchTerm
                        ? "No vendors match your search."
                        : "Click 'Add Vendor' to register hardware and software suppliers."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredVendors.map((vendor) => {
                  const totalRefs =
                    vendor.hardwareAssetsCount + vendor.saasLicensesCount;

                  return (
                    <tr
                      key={vendor.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Company Name & Address */}
                      <td className="w-[26%] lg:w-[26%] px-3 py-2.5 min-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-xs shrink-0 border border-slate-200 dark:border-slate-700">
                            {vendor.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-slate-900 dark:text-white truncate text-sm" title={vendor.name}>
                              {vendor.name}
                            </div>
                            {vendor.address && (
                              <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 truncate" title={vendor.address}>
                                <MapPin className="h-3 w-3 shrink-0" />
                                <span className="truncate">{vendor.address}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact Person */}
                      <td className="w-[16%] lg:w-[16%] px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300 min-w-0">
                        {vendor.contactName ? (
                          <div className="flex items-center gap-1.5 truncate" title={vendor.contactName}>
                            <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{vendor.contactName}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>

                      {/* Email & Phone */}
                      <td className="w-[22%] lg:w-[20%] px-3 py-2.5 text-xs min-w-0">
                        <div className="space-y-0.5 min-w-0">
                          {vendor.email && (
                            <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400 truncate" title={vendor.email}>
                              <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                              <a
                                href={`mailto:${vendor.email}`}
                                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate"
                              >
                                {vendor.email}
                              </a>
                            </div>
                          )}
                          {vendor.phone && (
                            <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400 truncate" title={vendor.phone}>
                              <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                              <span className="truncate">{vendor.phone}</span>
                            </div>
                          )}
                          {!vendor.email && !vendor.phone && (
                            <span className="text-slate-400 italic">None</span>
                          )}
                        </div>
                      </td>

                      {/* Website (hidden on tablet) */}
                      <td className="hidden lg:table-cell lg:w-[14%] px-3 py-2.5 text-xs truncate">
                        {vendor.website ? (
                          <a
                            href={
                              vendor.website.startsWith("http")
                                ? vendor.website
                                : `https://${vendor.website}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline inline-flex items-center gap-1 truncate"
                            title={vendor.website}
                          >
                            <span className="truncate">Website</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>

                      {/* Associated Records */}
                      <td className="w-[22%] lg:w-[12%] px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            title={`${vendor.hardwareAssetsCount} Hardware Assets Supplied`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
                          >
                            <Laptop className="h-3 w-3 text-blue-500" />
                            {vendor.hardwareAssetsCount}
                          </span>
                          <span
                            title={`${vendor.saasLicensesCount} SaaS Subscriptions`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 whitespace-nowrap shrink-0"
                          >
                            <KeyRound className="h-3 w-3 text-indigo-500" />
                            {vendor.saasLicensesCount}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="w-[14%] lg:w-[12%] px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setVendorToEdit(vendor)}
                            title="Edit Vendor"
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setVendorToDelete(vendor)}
                            disabled={totalRefs > 0}
                            title={
                              totalRefs > 0
                                ? "Cannot delete: Vendor has active hardware or licenses"
                                : "Delete Vendor"
                            }
                            className={`p-1 rounded-lg border transition-colors ${
                              totalRefs > 0
                                ? "opacity-30 cursor-not-allowed border-slate-200 dark:border-slate-800 text-slate-400"
                                : "border-red-200 dark:border-red-900/40 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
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
        <VendorFormModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* Edit Modal */}
      {vendorToEdit && (
        <VendorFormModal
          isOpen={!!vendorToEdit}
          onClose={() => setVendorToEdit(null)}
          vendorToEdit={vendorToEdit}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* Delete Modal */}
      {vendorToDelete && (
        <DeleteVendorModal
          isOpen={!!vendorToDelete}
          onClose={() => setVendorToDelete(null)}
          vendor={{
            id: vendorToDelete.id,
            name: vendorToDelete.name,
            assetCount: vendorToDelete.hardwareAssetsCount,
            licenseCount: vendorToDelete.saasLicensesCount,
          }}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}
