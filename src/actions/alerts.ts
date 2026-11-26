"use server";

import { prisma } from "@/lib/prisma";
import { AssetStatus, MaintenanceStatus, UserRole } from "@prisma/client";
import { requireRole } from "@/lib/authz";
import { handleActionError } from "@/lib/action-errors";

export interface LicenseAlertItem {
  id: string;
  name: string;
  renewalDate: string;
  daysUntil: number;
  isOverdue: boolean;
}

export interface WarrantyAlertItem {
  id: string;
  assetTag: string;
  model: string;
  warrantyExpires: string;
  daysUntil: number;
}

export interface MaintenanceAlertItem {
  id: string;
  title: string;
  status: string;
  type: string;
  assetTag: string;
}

export interface NavbarAlertsData {
  licenses: LicenseAlertItem[];
  warranties: WarrantyAlertItem[];
  maintenance: MaintenanceAlertItem[];
  totalCount: number;
}

/**
 * Retrieves alerts for the navbar notification bell:
 * 1. Licenses renewing in 30 days or overdue
 * 2. Warranties expiring in 60 days (excluding RETIRED and DISPOSED)
 * 3. Open maintenance tickets (SCHEDULED or IN_PROGRESS)
 * 
 * Accessible to Admin and IT Manager roles only.
 * Computed dynamically from dates in queries with no stored flags.
 */
export async function getNavbarAlerts(): Promise<{
  success: boolean;
  data?: NavbarAlertsData;
  error?: string;
}> {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }

    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysFromNow = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    const [renewingLicenses, expiringWarranties, openMaintenance] = await Promise.all([
      // 1. Licenses renewing in 30 days or overdue (excluding CANCELLED)
      prisma.saaSLicense.findMany({
        where: {
          status: { not: "CANCELLED" },
          renewalDate: { lte: thirtyDaysFromNow },
        },
        select: {
          id: true,
          name: true,
          renewalDate: true,
          status: true,
        },
        orderBy: { renewalDate: "asc" },
      }),

      // 2. Warranties expiring in 60 days (excluding RETIRED and DISPOSED)
      prisma.hardwareAsset.findMany({
        where: {
          status: { notIn: [AssetStatus.RETIRED, AssetStatus.DISPOSED] },
          warrantyExpires: {
            gte: now,
            lte: sixtyDaysFromNow,
          },
        },
        select: {
          id: true,
          assetTag: true,
          model: true,
          warrantyExpires: true,
        },
        orderBy: { warrantyExpires: "asc" },
      }),

      // 3. Open maintenance tickets
      prisma.maintenanceLog.findMany({
        where: {
          status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
        },
        select: {
          id: true,
          title: true,
          status: true,
          type: true,
          asset: {
            select: {
              assetTag: true,
            },
          },
        },
        orderBy: { startDate: "desc" },
      }),
    ]);

    const formattedLicenses: LicenseAlertItem[] = renewingLicenses.map((lic) => {
      const renewal = new Date(lic.renewalDate);
      const daysUntil = Math.ceil((renewal.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return {
        id: lic.id,
        name: lic.name,
        renewalDate: lic.renewalDate.toISOString(),
        daysUntil,
        isOverdue: lic.status === "EXPIRED" || daysUntil < 0,
      };
    });

    const formattedWarranties: WarrantyAlertItem[] = expiringWarranties.map((w) => {
      const expiry = new Date(w.warrantyExpires!);
      const daysUntil = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return {
        id: w.id,
        assetTag: w.assetTag,
        model: w.model,
        warrantyExpires: w.warrantyExpires!.toISOString(),
        daysUntil,
      };
    });

    const formattedMaintenance: MaintenanceAlertItem[] = openMaintenance.map((m) => ({
      id: m.id,
      title: m.title,
      status: m.status,
      type: m.type,
      assetTag: m.asset?.assetTag || "Asset",
    }));

    const totalCount =
      formattedLicenses.length + formattedWarranties.length + formattedMaintenance.length;

    return {
      success: true,
      data: {
        licenses: formattedLicenses,
        warranties: formattedWarranties,
        maintenance: formattedMaintenance,
        totalCount,
      },
    };
  } catch (error: any) {
    return handleActionError(error, "Failed to fetch navbar alerts");
  }
}
