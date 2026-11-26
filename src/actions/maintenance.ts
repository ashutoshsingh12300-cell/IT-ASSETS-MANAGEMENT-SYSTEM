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
  MaintenanceType,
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

const VALID_MAINTENANCE_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  [MaintenanceStatus.SCHEDULED]: [MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.CANCELLED],
  [MaintenanceStatus.IN_PROGRESS]: [MaintenanceStatus.COMPLETED, MaintenanceStatus.CANCELLED],
  [MaintenanceStatus.COMPLETED]: [],
  [MaintenanceStatus.CANCELLED]: [],
};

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
 * Creates a SCHEDULED ticket only, forces type REPAIR, and rejects if the asset
 * already has an open ticket ('A maintenance ticket is already open for this device').
 * Does NOT change the asset status (asset moves to IN_MAINTENANCE only when IT sets ticket to IN_PROGRESS).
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

      // Guard: Reject if the asset already has an open ticket
      const openTicket = await tx.maintenanceLog.findFirst({
        where: {
          assetId: validated.assetId,
          status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
        },
      });

      if (openTicket) {
        throw new Error("A maintenance ticket is already open for this device");
      }

      // Create SCHEDULED ticket, forcing type REPAIR. Do NOT change asset status.
      const ticket = await tx.maintenanceLog.create({
        data: {
          assetId: validated.assetId,
          title: validated.title,
          description: validated.description,
          type: MaintenanceType.REPAIR,
          status: MaintenanceStatus.SCHEDULED,
          startDate: new Date(),
          reportedById: actor.id,
        },
        include: {
          asset: true,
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
            type: MaintenanceType.REPAIR,
            status: MaintenanceStatus.SCHEDULED,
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
 * Updates maintenance status according to the transition table:
 * SCHEDULED -> IN_PROGRESS or CANCELLED;
 * IN_PROGRESS -> COMPLETED or CANCELLED;
 * COMPLETED and CANCELLED are final.
 * When set to IN_PROGRESS, moves asset to IN_MAINTENANCE (unless RETIRED, DISPOSED or MISSING).
 * When finishing (COMPLETED or CANCELLED), restores asset to ASSIGNED or IN_STORAGE
 * only if the asset's current status is IN_MAINTENANCE and no other open ticket exists.
 * Never changes an asset that is RETIRED, DISPOSED or MISSING.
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

      // (1) Check transition table
      if (oldStatus === MaintenanceStatus.COMPLETED || oldStatus === MaintenanceStatus.CANCELLED) {
        throw new Error(
          `Cannot update ticket: Tickets in ${oldStatus} status are final and cannot be modified.`
        );
      }

      const allowedTransitions = VALID_MAINTENANCE_TRANSITIONS[oldStatus] || [];
      if (!allowedTransitions.includes(newStatus)) {
        throw new Error(
          `Invalid status transition: A ticket in ${oldStatus} status can only transition to ${allowedTransitions.join(" or ")}.`
        );
      }

      let newAssetStatus = asset.status;
      let newAssetLocation = asset.location;

      // When moving to IN_PROGRESS:
      // Asset moves to IN_MAINTENANCE only when IT sets the ticket to IN_PROGRESS.
      // Never change an asset that is RETIRED, DISPOSED or MISSING.
      if (newStatus === MaintenanceStatus.IN_PROGRESS) {
        const unchangeableStatuses: AssetStatus[] = [
          AssetStatus.RETIRED,
          AssetStatus.DISPOSED,
          AssetStatus.MISSING,
        ];
        if (unchangeableStatuses.includes(asset.status)) {
          throw new Error(
            `Cannot start maintenance: Asset is currently ${asset.status.replace("_", " ")}.`
          );
        }

        newAssetStatus = AssetStatus.IN_MAINTENANCE;
        newAssetLocation = "IT Repair Lab";
        await tx.hardwareAsset.update({
          where: { id: asset.id },
          data: {
            status: AssetStatus.IN_MAINTENANCE,
            location: "IT Repair Lab",
          },
        });
      } else if (
        newStatus === MaintenanceStatus.COMPLETED ||
        newStatus === MaintenanceStatus.CANCELLED
      ) {
        // (2) When finishing a ticket, restore the asset to ASSIGNED or IN_STORAGE
        // only if the asset's current status is IN_MAINTENANCE and no other open ticket exists.
        // Never change an asset that is RETIRED, DISPOSED or MISSING.
        if (asset.status === AssetStatus.IN_MAINTENANCE) {
          const otherOpenTicketsCount = await tx.maintenanceLog.count({
            where: {
              assetId: asset.id,
              id: { not: ticketId },
              status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
            },
          });

          if (otherOpenTicketsCount === 0) {
            if (asset.assignedToId) {
              newAssetStatus = AssetStatus.ASSIGNED;
              newAssetLocation = asset.assignedTo?.name
                ? `Deployed - ${asset.assignedTo.name}`
                : "Deployed - Employee";
            } else {
              newAssetStatus = AssetStatus.IN_STORAGE;
              newAssetLocation = "HQ IT Storage Locker B";
            }

            await tx.hardwareAsset.update({
              where: { id: asset.id },
              data: {
                status: newAssetStatus,
                location: newAssetLocation,
              },
            });
          }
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
