"use server";

import { prisma } from "@/lib/prisma";
import { assetFormSchema, AssetFormValues } from "@/lib/validations/asset";
import { AssetStatus, AuditAction, MaintenanceStatus, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/authz";

import { handleActionError, ActionError } from "@/lib/action-errors";

export type ActionSuccess<T = any> = { success: true; data: T };
export type { ActionError };
export type ActionResult<T = any> = ActionSuccess<T> | ActionError;

export async function createAsset(data: AssetFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    // Validate with Zod
    const validated = assetFormSchema.parse(data);

    // Guard: Cannot create directly in ASSIGNED status without an assignee
    if (validated.status === AssetStatus.ASSIGNED) {
      return {
        success: false,
        error: "Cannot create an asset with status ASSIGNED. Please create it in storage and use the Assign action to assign it to an employee.",
      };
    }

    const createdAsset = await prisma.$transaction(async (tx) => {
      // Check unique constraints
      const existingTag = await tx.hardwareAsset.findUnique({
        where: { assetTag: validated.assetTag },
      });
      if (existingTag) {
        throw new Error(`Asset Tag "${validated.assetTag}" already exists.`);
      }

      const existingSerial = await tx.hardwareAsset.findUnique({
        where: { serialNumber: validated.serialNumber },
      });
      if (existingSerial) {
        throw new Error(`Serial Number "${validated.serialNumber}" already exists.`);
      }

      // Create asset
      const asset = await tx.hardwareAsset.create({
        data: {
          assetTag: validated.assetTag,
          serialNumber: validated.serialNumber,
          model: validated.model,
          type: validated.type,
          status: validated.status,
          purchaseCost: validated.purchaseCost,
          purchaseDate: new Date(validated.purchaseDate),
          warrantyExpires: validated.warrantyExpires ? new Date(validated.warrantyExpires) : null,
          location: validated.location,
          vendorId: validated.vendorId || null,
          departmentId: validated.departmentId || null,
          notes: validated.notes || null,
        },
      });

      // Write AuditLog row
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.CREATE,
          entityType: "HardwareAsset",
          entityId: asset.id,
          details: {
            assetTag: asset.assetTag,
            model: asset.model,
            serialNumber: asset.serialNumber,
            status: asset.status,
            cost: String(asset.purchaseCost),
          },
        },
      });

      return asset;
    });

    revalidatePath("/assets");
    revalidatePath("/dashboard");
    return { success: true, data: createdAsset };
  } catch (error: any) {
    return handleActionError(error);
  }
}

export async function updateAsset(id: string, data: AssetFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = assetFormSchema.parse(data);

    const updatedAsset = await prisma.$transaction(async (tx) => {
      // Verify unique constraints on change
      const existingTag = await tx.hardwareAsset.findFirst({
        where: { assetTag: validated.assetTag, NOT: { id } },
      });
      if (existingTag) {
        throw new Error(`Asset Tag "${validated.assetTag}" is already used by another asset.`);
      }

      const existingSerial = await tx.hardwareAsset.findFirst({
        where: { serialNumber: validated.serialNumber, NOT: { id } },
      });
      if (existingSerial) {
        throw new Error(`Serial Number "${validated.serialNumber}" is already used by another asset.`);
      }

      const oldAsset = await tx.hardwareAsset.findUnique({ where: { id } });
      if (!oldAsset) {
        throw new Error("Asset not found");
      }

      // Guard: Cannot set status to ASSIGNED if there is no assignee
      if (validated.status === AssetStatus.ASSIGNED && !oldAsset.assignedToId) {
        throw new Error(
          "Cannot change status to ASSIGNED directly without an assignee. Please use the Assign action to assign this asset to an employee."
        );
      }

      // Apply the same assignee-clearing rule as changeAssetStatus:
      // moving to IN_STORAGE, RETIRED or DISPOSED clears assignedToId and assignedDate
      const shouldClearAssignee = (
        [AssetStatus.IN_STORAGE, AssetStatus.RETIRED, AssetStatus.DISPOSED] as AssetStatus[]
      ).includes(validated.status);

      const updated = await tx.hardwareAsset.update({
        where: { id },
        data: {
          assetTag: validated.assetTag,
          serialNumber: validated.serialNumber,
          model: validated.model,
          type: validated.type,
          status: validated.status,
          purchaseCost: validated.purchaseCost,
          purchaseDate: new Date(validated.purchaseDate),
          warrantyExpires: validated.warrantyExpires ? new Date(validated.warrantyExpires) : null,
          location: validated.location,
          vendorId: validated.vendorId || null,
          departmentId: validated.departmentId || null,
          notes: validated.notes || null,
          assignedToId: shouldClearAssignee ? null : oldAsset.assignedToId,
          assignedDate: shouldClearAssignee ? null : oldAsset.assignedDate,
        },
      });

      // Write AuditLog row inside transaction
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.UPDATE,
          entityType: "HardwareAsset",
          entityId: id,
          details: {
            assetTag: updated.assetTag,
            oldStatus: oldAsset.status,
            newStatus: updated.status,
            oldModel: oldAsset.model,
            newModel: updated.model,
          },
        },
      });

      // (3) When the new status is RETIRED, DISPOSED or MISSING, cancel all open tickets inside the same transaction
      if (
        validated.status === AssetStatus.RETIRED ||
        validated.status === AssetStatus.DISPOSED ||
        validated.status === AssetStatus.MISSING
      ) {
        const openTickets = await tx.maintenanceLog.findMany({
          where: {
            assetId: id,
            status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
          },
        });

        for (const ticket of openTickets) {
          const appendNote = `Cancelled: asset marked ${validated.status}`;
          const updatedDescription = ticket.description
            ? `${ticket.description} | ${appendNote}`
            : appendNote;

          await tx.maintenanceLog.update({
            where: { id: ticket.id },
            data: {
              status: MaintenanceStatus.CANCELLED,
              description: updatedDescription,
            },
          });

          await tx.auditLog.create({
            data: {
              actorId: actor.id,
              action: AuditAction.MAINTENANCE,
              entityType: "MaintenanceLog",
              entityId: ticket.id,
              details: {
                event: "MAINTENANCE_TICKET_CANCELLED",
                ticketId: ticket.id,
                assetTag: updated.assetTag,
                title: ticket.title,
                reason: appendNote,
                assetStatus: validated.status,
              },
            },
          });
        }
      }

      return updated;
    });

    revalidatePath("/assets");
    revalidatePath("/maintenance");
    revalidatePath("/dashboard");
    return { success: true, data: updatedAsset };
  } catch (error: any) {
    return handleActionError(error);
  }
}

export async function deleteAsset(id: string): Promise<{ success: true } | ActionError> {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    await prisma.$transaction(async (tx) => {
      const asset = await tx.hardwareAsset.findUnique({ where: { id } });
      if (!asset) {
        throw new Error("Asset not found");
      }

      // Guard: Block deleting an asset that is ASSIGNED
      if (asset.status === AssetStatus.ASSIGNED || asset.assignedToId) {
        throw new Error(
          "Cannot delete an asset that is currently assigned to an employee. Please return the asset to storage before deleting."
        );
      }

      // Delete associated maintenance logs first
      await tx.maintenanceLog.deleteMany({ where: { assetId: id } });

      await tx.hardwareAsset.delete({ where: { id } });

      // Write AuditLog row
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.DELETE,
          entityType: "HardwareAsset",
          entityId: id,
          details: {
            assetTag: asset.assetTag,
            model: asset.model,
            serialNumber: asset.serialNumber,
          },
        },
      });
    });

    revalidatePath("/assets");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return handleActionError(error);
  }
}

export async function assignAsset(assetId: string, userId: string, notes?: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Guard: Check target user
      const targetUser = await tx.user.findUnique({ where: { id: userId } });
      if (!targetUser) {
        throw new Error("Target employee not found");
      }

      if (!targetUser.isActive) {
        throw new Error(`Cannot assign asset to "${targetUser.name}": Account is deactivated.`);
      }

      // 2. Guard: Check current asset status
      const asset = await tx.hardwareAsset.findUnique({ where: { id: assetId } });
      if (!asset) {
        throw new Error("Asset not found");
      }

      const unassignableStatuses: AssetStatus[] = [
        AssetStatus.RETIRED,
        AssetStatus.DISPOSED,
        AssetStatus.IN_MAINTENANCE,
        AssetStatus.MISSING,
      ];
      if (unassignableStatuses.includes(asset.status)) {
        throw new Error(
          `Cannot assign asset: Asset is currently ${asset.status.replace("_", " ")}. Assets in maintenance, retired, disposed, or missing cannot be assigned.`
        );
      }

      if (asset.status === AssetStatus.ASSIGNED || asset.assignedToId) {
        throw new Error(
          "Asset is already assigned to an employee. Please return the asset to storage before re-assigning it."
        );
      }

      const now = new Date();

      // 3. Atomic assign using updateMany with optimistic lock on IN_STORAGE and assignedToId null
      const updateResult = await tx.hardwareAsset.updateMany({
        where: {
          id: assetId,
          status: AssetStatus.IN_STORAGE,
          assignedToId: null,
        },
        data: {
          assignedToId: userId,
          assignedDate: now,
          status: AssetStatus.ASSIGNED,
          departmentId: targetUser.departmentId || asset.departmentId,
          location: `Deployed - ${targetUser.name}`,
          notes: notes ? `${asset.notes ? asset.notes + " | " : ""}${notes}` : asset.notes,
        },
      });

      if (updateResult.count === 0) {
        throw new Error(
          "Failed to assign asset: The asset is no longer available in storage (it may have been assigned or modified simultaneously)."
        );
      }

      // 4. Write AuditLog row inside the transaction
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.ASSIGN,
          entityType: "HardwareAsset",
          entityId: assetId,
          details: {
            assetTag: asset.assetTag,
            model: asset.model,
            assignedToId: userId,
            assignedToName: targetUser.name,
            assignedToEmail: targetUser.email,
            assignedDate: now.toISOString(),
            notes: notes || undefined,
          },
        },
      });

      const updatedAsset = await tx.hardwareAsset.findUnique({
        where: { id: assetId },
      });
      return updatedAsset;
    });

    revalidatePath("/assets");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error);
  }
}

export async function returnAsset(assetId: string, notes?: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const result = await prisma.$transaction(async (tx) => {
      const asset = await tx.hardwareAsset.findUnique({
        where: { id: assetId },
        include: { assignedTo: true },
      });
      if (!asset) {
        throw new Error("Asset not found");
      }

      const previousAssigneeName = asset.assignedTo?.name || "Unassigned";
      const previousAssigneeEmail = asset.assignedTo?.email || null;

      const now = new Date();
      const updatedAsset = await tx.hardwareAsset.update({
        where: { id: assetId },
        data: {
          assignedToId: null,
          assignedDate: null, // Clear assignedDate
          status: AssetStatus.IN_STORAGE,
          location: "HQ IT Storage Locker B",
          notes: notes ? `${asset.notes ? asset.notes + " | Return: " : "Return: "}${notes}` : asset.notes,
        },
      });

      // Write AuditLog row (RETURN) inside transaction
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.RETURN,
          entityType: "HardwareAsset",
          entityId: assetId,
          details: {
            assetTag: asset.assetTag,
            model: asset.model,
            previousAssigneeName,
            previousAssigneeEmail,
            returnedAt: now.toISOString(),
            notes: notes || undefined,
          },
        },
      });

      return updatedAsset;
    });

    revalidatePath("/assets");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error);
  }
}

export async function changeAssetStatus(assetId: string, newStatus: AssetStatus, notes?: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const result = await prisma.$transaction(async (tx) => {
      const asset = await tx.hardwareAsset.findUnique({ where: { id: assetId } });
      if (!asset) {
        throw new Error("Asset not found");
      }

      const oldStatus = asset.status;

      // Guard: Cannot change status to ASSIGNED directly without assigning to a user
      if (newStatus === AssetStatus.ASSIGNED && !asset.assignedToId) {
        throw new Error(
          "Cannot change status to ASSIGNED directly. Please use the Assign action to assign this asset to an employee."
        );
      }

      // Clear assignedToId and assignedDate if moving to IN_STORAGE, RETIRED, or DISPOSED
      const shouldClearAssignee = (
        [AssetStatus.IN_STORAGE, AssetStatus.RETIRED, AssetStatus.DISPOSED] as AssetStatus[]
      ).includes(newStatus);

      const updatedAsset = await tx.hardwareAsset.update({
        where: { id: assetId },
        data: {
          status: newStatus,
          assignedToId: shouldClearAssignee ? null : asset.assignedToId,
          assignedDate: shouldClearAssignee ? null : asset.assignedDate,
          location:
            newStatus === AssetStatus.IN_MAINTENANCE
              ? "IT Repair Lab"
              : newStatus === AssetStatus.RETIRED
              ? "Decommissioning Warehouse"
              : asset.location,
          notes: notes ? `${asset.notes ? asset.notes + " | " : ""}${notes}` : asset.notes,
        },
      });

      // Write AuditLog row (STATUS_CHANGE) inside transaction
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.STATUS_CHANGE,
          entityType: "HardwareAsset",
          entityId: assetId,
          details: {
            assetTag: asset.assetTag,
            model: asset.model,
            oldStatus,
            newStatus,
            notes: notes || undefined,
          },
        },
      });

      // (3) When the new status is RETIRED, DISPOSED or MISSING, cancel all open tickets inside the same transaction
      if (
        newStatus === AssetStatus.RETIRED ||
        newStatus === AssetStatus.DISPOSED ||
        newStatus === AssetStatus.MISSING
      ) {
        const openTickets = await tx.maintenanceLog.findMany({
          where: {
            assetId,
            status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
          },
        });

        for (const ticket of openTickets) {
          const appendNote = `Cancelled: asset marked ${newStatus}`;
          const updatedDescription = ticket.description
            ? `${ticket.description} | ${appendNote}`
            : appendNote;

          await tx.maintenanceLog.update({
            where: { id: ticket.id },
            data: {
              status: MaintenanceStatus.CANCELLED,
              description: updatedDescription,
            },
          });

          await tx.auditLog.create({
            data: {
              actorId: actor.id,
              action: AuditAction.MAINTENANCE,
              entityType: "MaintenanceLog",
              entityId: ticket.id,
              details: {
                event: "MAINTENANCE_TICKET_CANCELLED",
                ticketId: ticket.id,
                assetTag: asset.assetTag,
                title: ticket.title,
                reason: appendNote,
                assetStatus: newStatus,
              },
            },
          });
        }
      }

      return updatedAsset;
    });

    revalidatePath("/assets");
    revalidatePath("/maintenance");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error);
  }
}

/**
 * Bulk imports hardware assets from validated CSV rows.
 * Rejects more than 500 rows.
 * Returns { imported, skippedDuplicates, invalid: [{ row, errors }] }
 * so submitted = imported + skipped + invalid.
 * All inserts and the single AuditLog entry run in one transaction.
 * Costs in the input are USD.
 */
export async function importAssets(rows: AssetFormValues[]) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    if (!Array.isArray(rows) || rows.length === 0) {
      return { success: false, error: "No asset records provided for import." };
    }

    // (2) Reject more than 500 rows
    if (rows.length > 500) {
      return { success: false, error: "Cannot import more than 500 rows at a time." };
    }

    const result = await prisma.$transaction(
      async (tx) => {
        // Query existing asset tags and serial numbers from the database
        const existingAssets = await tx.hardwareAsset.findMany({
          select: { assetTag: true, serialNumber: true },
        });

        const dbTags = new Set(existingAssets.map((a) => a.assetTag.toLowerCase()));
        const dbSerials = new Set(existingAssets.map((a) => a.serialNumber.toLowerCase()));

        const seenBatchTags = new Set<string>();
        const seenBatchSerials = new Set<string>();

        const createdAssets: any[] = [];
        let skippedDuplicates = 0;
        const invalid: { row: number; errors: string[] }[] = [];

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const rowNumber = i + 1;

          const parsed = assetFormSchema.safeParse(row);
          if (!parsed.success) {
            invalid.push({
              row: rowNumber,
              errors: parsed.error.issues.map(
                (iss) => `${iss.path.join(".") || "field"}: ${iss.message}`
              ),
            });
            continue;
          }

          const data = parsed.data;
          const tagLower = data.assetTag.toLowerCase();
          const serialLower = data.serialNumber.toLowerCase();

          // Skip duplicate if present in database or already encountered in this batch
          if (
            dbTags.has(tagLower) ||
            dbSerials.has(serialLower) ||
            seenBatchTags.has(tagLower) ||
            seenBatchSerials.has(serialLower)
          ) {
            skippedDuplicates++;
            continue;
          }

          seenBatchTags.add(tagLower);
          seenBatchSerials.add(serialLower);

          // Force IN_STORAGE if status is ASSIGNED because CSV import does not assign users
          const effectiveStatus =
            data.status === AssetStatus.ASSIGNED ? AssetStatus.IN_STORAGE : data.status;

          const created = await tx.hardwareAsset.create({
            data: {
              assetTag: data.assetTag,
              serialNumber: data.serialNumber,
              model: data.model,
              type: data.type,
              status: effectiveStatus,
              purchaseCost: data.purchaseCost,
              purchaseDate: new Date(data.purchaseDate),
              warrantyExpires: data.warrantyExpires ? new Date(data.warrantyExpires) : null,
              location: data.location || "HQ IT Storage",
              vendorId: data.vendorId || null,
              departmentId: data.departmentId || null,
              notes: data.notes || null,
            },
          });

          createdAssets.push(created);
        }

        // Write one AuditLog entry with the counts
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            action: AuditAction.CREATE,
            entityType: "HardwareAsset",
            entityId: "BULK_IMPORT",
            details: {
              source: "CSV_IMPORT",
              totalSubmitted: rows.length,
              importedCount: createdAssets.length,
              skippedDuplicatesCount: skippedDuplicates,
              invalidCount: invalid.length,
              importedTags: createdAssets.map((a) => a.assetTag),
              message: `Imported ${createdAssets.length} assets from CSV (${skippedDuplicates} duplicates skipped, ${invalid.length} invalid)`,
            },
          },
        });

        return {
          imported: createdAssets.length,
          skippedDuplicates,
          invalid,
          // Backwards compatibility fields
          importedCount: createdAssets.length,
          skippedCount: skippedDuplicates,
          totalSubmitted: rows.length,
        };
      },
      {
        maxWait: 15000,
        timeout: 30000,
      }
    );

    revalidatePath("/assets");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error);
  }
}
