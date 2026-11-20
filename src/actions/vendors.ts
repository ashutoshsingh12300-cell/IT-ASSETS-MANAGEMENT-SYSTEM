"use server";

import { prisma } from "@/lib/prisma";
import { AuditAction, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/authz";
import { vendorFormSchema, VendorFormValues } from "@/lib/validations/vendor";

export async function createVendor(input: VendorFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = vendorFormSchema.parse(input);

    // Check unique vendor name
    const existing = await prisma.vendor.findFirst({
      where: {
        name: { equals: validated.name.trim(), mode: "insensitive" },
      },
    });

    if (existing) {
      return {
        success: false,
        error: `A vendor with name "${validated.name}" already exists.`,
      };
    }

    const vendor = await prisma.$transaction(async (tx) => {
      const created = await tx.vendor.create({
        data: {
          name: validated.name.trim(),
          contactName: validated.contactName?.trim() || null,
          email: validated.email?.trim() || null,
          phone: validated.phone?.trim() || null,
          website: validated.website?.trim() || null,
          address: validated.address?.trim() || null,
        },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.CREATE,
          entityType: "Vendor",
          entityId: created.id,
          details: {
            name: created.name,
            contactName: created.contactName,
            email: created.email,
            phone: created.phone,
            website: created.website,
          },
        },
      });

      return created;
    });

    revalidatePath("/vendors");
    revalidatePath("/assets");
    revalidatePath("/licenses");
    revalidatePath("/dashboard");

    return { success: true, data: vendor };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to create vendor.",
    };
  }
}

export async function updateVendor(id: string, input: VendorFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = vendorFormSchema.parse(input);

    const result = await prisma.$transaction(async (tx) => {
      const existingVendor = await tx.vendor.findUnique({
        where: { id },
      });
      if (!existingVendor) {
        throw new Error("Vendor not found.");
      }

      // Check duplicate name
      const conflict = await tx.vendor.findFirst({
        where: {
          NOT: { id },
          name: { equals: validated.name.trim(), mode: "insensitive" },
        },
      });

      if (conflict) {
        throw new Error(`Another vendor with name "${validated.name}" already exists.`);
      }

      const updated = await tx.vendor.update({
        where: { id },
        data: {
          name: validated.name.trim(),
          contactName: validated.contactName?.trim() || null,
          email: validated.email?.trim() || null,
          phone: validated.phone?.trim() || null,
          website: validated.website?.trim() || null,
          address: validated.address?.trim() || null,
        },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.UPDATE,
          entityType: "Vendor",
          entityId: id,
          details: {
            oldName: existingVendor.name,
            newName: updated.name,
            oldContactName: existingVendor.contactName,
            newContactName: updated.contactName,
            oldEmail: existingVendor.email,
            newEmail: updated.email,
          },
        },
      });

      return updated;
    });

    revalidatePath("/vendors");
    revalidatePath("/assets");
    revalidatePath("/licenses");
    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to update vendor.",
    };
  }
}

export async function deleteVendor(id: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const result = await prisma.$transaction(async (tx) => {
      const vendor = await tx.vendor.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              hardwareAssets: true,
              saasLicenses: true,
            },
          },
        },
      });

      if (!vendor) {
        throw new Error("Vendor not found.");
      }

      const { hardwareAssets, saasLicenses } = vendor._count;
      if (hardwareAssets > 0 || saasLicenses > 0) {
        throw new Error(
          `Cannot delete vendor "${vendor.name}": It is currently associated with ${hardwareAssets} hardware asset(s) and ${saasLicenses} SaaS license(s). Reassign them first.`
        );
      }

      await tx.vendor.delete({
        where: { id },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.DELETE,
          entityType: "Vendor",
          entityId: id,
          details: {
            name: vendor.name,
          },
        },
      });

      return { id, name: vendor.name };
    });

    revalidatePath("/vendors");
    revalidatePath("/assets");
    revalidatePath("/licenses");
    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to delete vendor.",
    };
  }
}
