"use server";

import { prisma } from "@/lib/prisma";
import {
  maintenanceFormSchema,
  MaintenanceFormValues,
  employeeReportSchema,
  EmployeeReportValues,
} from "@/lib/validations/maintenance";
import {
  AssetStatus,
  AuditAction,
  MaintenanceStatus,
  UserRole,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser, requireRole } from "@/lib/authz";

export type ActionSuccess<T = any> = { success: true; data: T };
export type ActionError = { success: false; error: string };
export type ActionResult<T = any> = ActionSuccess<T> | ActionError;

function handleActionError(error: any): ActionError {
  if (error instanceof z.ZodError) {
    const messages = error.issues.map((i) => i.message).join(", ");
    return { success: false, error: messages };
  }
  return { success: false, error: error.message || "An unexpected error occurred" };
}

/**
 * Creates a maintenance ticket (Admin / IT Manager)
 * Sets asset status to IN_MAINTENANCE while preserving its current assignee.
 */
export async function createMaintenanceTicket(data: MaintenanceFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = maintenanceFormSchema.parse(data);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Verify asset exists
      const asset = await tx.hardwareAsset.findUnique({
        where: { id: validated.assetId },
        include: { assignedTo: true },
      });

      if (!asset) {
        throw new Error("Asset not found");
      }

      // Guard: Cannot log maintenance on retired or disposed assets
      if (asset.status === AssetStatus.RETIRED || asset.status === AssetStatus.DISPOSED) {
        throw new Error(
          `Cannot log maintenance on an asset with status ${asset.status.replace("_", " ")}.`
        );
      }

      // 2. If performedBy specified, verify user exists
      if (validated.performedById) {
        const tech = await tx.user.findUnique({
          where: { id: validated.performedById },
        });
        if (!tech) {
          throw new Error("Assigned technician / IT staff member not found");
        }
      }

      // 3. Create MaintenanceLog record
      const ticket = await tx.maintenanceLog.create({
        data: {
          assetId: validated.assetId,
          title: validated.title,
          description: validated.description,
          type: validated.type,
          status: MaintenanceStatus.SCHEDULED,
          cost: validated.cost !== null && validated.cost !== undefined ? validated.cost : null,
          startDate: new Date(validated.startDate),
          reportedById: actor.id,
          performedById: validated.performedById || null,
        },
        include: {
          asset: true,
          reportedBy: { select: { id: true, name: true, email: true } },
          performedBy: { select: { id: true, name: true, email: true } },
        },
      });

      // 4. Update asset status to IN_MAINTENANCE, keeping assignee intact
      await tx.hardwareAsset.update({
        where: { id: asset.id },
        data: {
          status: AssetStatus.IN_MAINTENANCE,
          location: "IT Repair Lab",
        },
      });

      // 5. Write AuditLog row
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.MAINTENANCE,
          entityType: "MaintenanceLog",
          entityId: ticket.id,
          details: {
            event: "MAINTENANCE_TICKET_CREATED",
            ticketId: ticket.id,
            assetTag: asset.assetTag,
            model: asset.model,
            title: ticket.title,
            type: ticket.type,
            status: ticket.status,
            cost: ticket.cost ? String(ticket.cost) : "0",
            startDate: ticket.startDate.toISOString(),
            assignedAssigneeKept: asset.assignedTo?.name || null,
          },
        },
      });

      return ticket;
    });

    revalidatePath("/maintenance");
    revalidatePath("/assets");
    revalidatePath(`/assets/${result.asset.assetTag}`);
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error);
  }
}

/**
 * Allows an employee to report an issue for their own assigned asset only.
 * Creates a SCHEDULED ticket with reportedById = employee.id, sets asset to IN_MAINTENANCE.
 */
export async function reportIssueByEmployee(data: EmployeeReportValues) {
  try {
    const auth = await getSessionUser();
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = employeeReportSchema.parse(data);

    const result = await prisma.$transaction(async (tx) => {
      const asset = await tx.hardwareAsset.findUnique({
        where: { id: validated.assetId },
        include: { assignedTo: true },
      });

      if (!asset) {
        throw new Error("Asset not found");
      }

      // Guard: Employees can report an issue on their own assigned asset only
      if (actor.role === UserRole.EMPLOYEE && asset.assignedToId !== actor.id) {
        throw new Error(
          "Access denied: You can only report maintenance issues for hardware devices currently assigned to you."
        );
      }

      // Create SCHEDULED ticket
      const ticket = await tx.maintenanceLog.create({
        data: {
          assetId: validated.assetId,
          title: validated.title,
          description: validated.description,
          type: validated.type,
          status: MaintenanceStatus.SCHEDULED,
          startDate: new Date(),
          reportedById: actor.id,
        },
        include: {
          asset: true,
        },
      });

      // Move asset to IN_MAINTENANCE (retaining assignee)
      await tx.hardwareAsset.update({
        where: { id: asset.id },
        data: {
          status: AssetStatus.IN_MAINTENANCE,
        },
      });

      // Write AuditLog row
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.MAINTENANCE,
          entityType: "MaintenanceLog",
          entityId: ticket.id,
          details: {
            event: "EMPLOYEE_ISSUE_REPORTED",
            ticketId: ticket.id,
            assetTag: asset.assetTag,
            model: asset.model,
            title: ticket.title,
            reportedByName: actor.name,
            reportedByEmail: actor.email,
          },
        },
      });

      return ticket;
    });

    revalidatePath("/maintenance");
    revalidatePath("/assets");
    revalidatePath(`/assets/${result.asset.assetTag}`);
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error);
  }
}

/**
 * Updates maintenance status:
 * SCHEDULED -> IN_PROGRESS -> COMPLETED or CANCELLED.
 * Completing sets completionDate and returns the asset to ASSIGNED if it has an assignee,
 * otherwise IN_STORAGE, in one transaction, but ONLY if no other open ticket exists for that asset.
 */
export async function updateMaintenanceStatus(
  ticketId: string,
  newStatus: MaintenanceStatus,
  cost?: number | null,
  completionNotes?: string | null
) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const result = await prisma.$transaction(async (tx) => {
      const ticket = await tx.maintenanceLog.findUnique({
        where: { id: ticketId },
        include: {
          asset: {
            include: { assignedTo: true },
          },
        },
      });

      if (!ticket) {
        throw new Error("Maintenance ticket not found");
      }

      const oldStatus = ticket.status;
      const asset = ticket.asset;
      const now = new Date();

      // Check if ticket is being completed or cancelled
      const isFinishing =
        newStatus === MaintenanceStatus.COMPLETED || newStatus === MaintenanceStatus.CANCELLED;

      let newAssetStatus = asset.status;
      let newAssetLocation = asset.location;

      if (isFinishing) {
        // Check if any OTHER open ticket exists for this asset
        const otherOpenTicketsCount = await tx.maintenanceLog.count({
          where: {
            assetId: asset.id,
            id: { not: ticketId },
            status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
          },
        });

        // Only return asset if no other open ticket exists for this device
        if (otherOpenTicketsCount === 0) {
          if (asset.assignedToId) {
            newAssetStatus = AssetStatus.ASSIGNED;
            newAssetLocation = `Deployed - ${asset.assignedTo?.name || "Employee"}`;
          } else {
            newAssetStatus = AssetStatus.IN_STORAGE;
            newAssetLocation = "HQ IT Storage Locker B";
          }

          // Update asset status
          await tx.hardwareAsset.update({
            where: { id: asset.id },
            data: {
              status: newAssetStatus,
              location: newAssetLocation,
            },
          });
        }
      } else if (newStatus === MaintenanceStatus.IN_PROGRESS) {
        // Make sure asset is marked IN_MAINTENANCE
        if (asset.status !== AssetStatus.IN_MAINTENANCE) {
          await tx.hardwareAsset.update({
            where: { id: asset.id },
            data: {
              status: AssetStatus.IN_MAINTENANCE,
              location: "IT Repair Lab",
            },
          });
        }
      }

      // Update MaintenanceLog
      const updatedTicket = await tx.maintenanceLog.update({
        where: { id: ticketId },
        data: {
          status: newStatus,
          completionDate:
            newStatus === MaintenanceStatus.COMPLETED
              ? ticket.completionDate || now
              : newStatus === MaintenanceStatus.CANCELLED
              ? null
              : ticket.completionDate,
          cost: cost !== undefined && cost !== null ? cost : ticket.cost,
          description: completionNotes
            ? `${ticket.description} | Resolution: ${completionNotes}`
            : ticket.description,
        },
        include: {
          asset: true,
          reportedBy: { select: { id: true, name: true, email: true } },
          performedBy: { select: { id: true, name: true, email: true } },
        },
      });

      // Write AuditLog row
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.MAINTENANCE,
          entityType: "MaintenanceLog",
          entityId: ticket.id,
          details: {
            event: "MAINTENANCE_STATUS_UPDATED",
            ticketId: ticket.id,
            assetTag: asset.assetTag,
            oldStatus,
            newStatus,
            assetStatusAfter: newAssetStatus,
            cost: updatedTicket.cost ? String(updatedTicket.cost) : "0",
            notes: completionNotes || undefined,
          },
        },
      });

      return updatedTicket;
    });

    revalidatePath("/maintenance");
    revalidatePath("/assets");
    revalidatePath(`/assets/${result.asset.assetTag}`);
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error);
  }
}
