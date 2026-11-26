"use server";

import { prisma } from "@/lib/prisma";
import {
  licenseFormSchema,
  LicenseFormValues,
} from "@/lib/validations/license";
import { AuditAction, LicenseStatus, Prisma, SeatStatus, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/authz";
import { handleActionError } from "@/lib/action-errors";

export async function createLicense(data: LicenseFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;
    const validated = licenseFormSchema.parse(data);

    const license = await prisma.saaSLicense.create({
      data: {
        name: validated.name,
        category: validated.category || null,
        licenseKey: validated.licenseKey || null,
        billingCycle: validated.billingCycle,
        costPerCycle: validated.costPerCycle,
        renewalDate: new Date(validated.renewalDate),
        totalSeats: validated.totalSeats,
        status: validated.status,
        vendorId: validated.vendorId || null,
        departmentId: validated.departmentId || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action: AuditAction.CREATE,
        entityType: "SaaSLicense",
        entityId: license.id,
        details: {
          name: license.name,
          billingCycle: license.billingCycle,
          costPerCycle: String(license.costPerCycle),
          totalSeats: license.totalSeats,
        },
      },
    });

    revalidatePath("/licenses");
    revalidatePath("/dashboard");
    return { success: true, data: license };
  } catch (error: any) {
    return handleActionError(error, "Failed to create license");
  }
}

export async function updateLicense(id: string, data: LicenseFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;
    const validated = licenseFormSchema.parse(data);

    const oldLicense = await prisma.saaSLicense.findUnique({
      where: { id },
      include: {
        seats: {
          where: { status: SeatStatus.ACTIVE },
          select: { id: true },
        },
      },
    });
    if (!oldLicense) {
      return { success: false, error: "License not found" };
    }

    // If new totalSeats is lower than existing assigned active seats, warn or enforce
    if (validated.totalSeats < oldLicense.seats.length) {
      return {
        success: false,
        error: `Cannot reduce total seats to ${validated.totalSeats}: There are currently ${oldLicense.seats.length} active assigned seats. Revoke seats before reducing capacity.`,
      };
    }

    const updatedLicense = await prisma.saaSLicense.update({
      where: { id },
      data: {
        name: validated.name,
        category: validated.category || null,
        licenseKey: validated.licenseKey || null,
        billingCycle: validated.billingCycle,
        costPerCycle: validated.costPerCycle,
        renewalDate: new Date(validated.renewalDate),
        totalSeats: validated.totalSeats,
        status: validated.status,
        vendorId: validated.vendorId || null,
        departmentId: validated.departmentId || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action: AuditAction.UPDATE,
        entityType: "SaaSLicense",
        entityId: id,
        details: {
          name: updatedLicense.name,
          oldSeats: oldLicense.totalSeats,
          newSeats: updatedLicense.totalSeats,
          cost: String(updatedLicense.costPerCycle),
        },
      },
    });

    revalidatePath("/licenses");
    revalidatePath(`/licenses/${id}`);
    revalidatePath("/dashboard");
    return { success: true, data: updatedLicense };
  } catch (error: any) {
    return handleActionError(error, "Failed to update license");
  }
}

export async function deleteLicense(id: string, forceRevokeSeats: boolean = false) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const result = await prisma.$transaction(async (tx) => {
      const license = await tx.saaSLicense.findUnique({
        where: { id },
        include: {
          seats: {
            where: { status: SeatStatus.ACTIVE },
            select: { id: true },
          },
        },
      });
      if (!license) {
        throw new Error("License not found");
      }

      const activeSeatsCount = license.seats.length;
      if (activeSeatsCount > 0 && !forceRevokeSeats) {
        throw new Error(
          `Cannot delete license: This license currently has ${activeSeatsCount} active assigned seat(s). Please confirm you want to delete the license and revoke ${activeSeatsCount} seat(s).`
        );
      }

      // Delete all associated seats first
      await tx.licenseSeat.deleteMany({ where: { licenseId: id } });
      await tx.saaSLicense.delete({ where: { id } });

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.DELETE,
          entityType: "SaaSLicense",
          entityId: id,
          details: {
            name: license.name,
            revokedSeatsCount: activeSeatsCount,
          },
        },
      });

      return { revokedSeatsCount: activeSeatsCount };
    });

    revalidatePath("/licenses");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error, "Failed to delete license");
  }
}

/**
 * Seat assignment MUST run inside a Prisma $transaction that rejects if
 * active seats >= totalSeats, and rejects duplicate user+license.
 * Writes an AuditLog row on assign.
 */
export async function assignSeat(licenseId: string, userId: string, notes?: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;
    const result = await prisma.$transaction(
      async (tx) => {
        // 1. Fetch license and currently active seats
        const license = await tx.saaSLicense.findUnique({
          where: { id: licenseId },
          include: {
            seats: {
              where: { status: SeatStatus.ACTIVE },
            },
          },
        });

        if (!license) {
          throw new Error("License not found.");
        }

        // Guard: Reject if license status is not ACTIVE
        if (license.status !== LicenseStatus.ACTIVE) {
          throw new Error(
            `Cannot assign seat: License status is ${license.status}. Only ACTIVE licenses can have seats assigned.`
          );
        }

        // 2. Reject if active seats >= totalSeats
        const activeCount = license.seats.length;
        if (activeCount >= license.totalSeats) {
          throw new Error(
            `Cannot assign seat: All ${license.totalSeats} seats are occupied (${activeCount}/${license.totalSeats}). Increase total seats or revoke an unused seat.`
          );
        }

        // 3. Reject duplicate user + license
        const existingSeat = await tx.licenseSeat.findUnique({
          where: {
            licenseId_userId: {
              licenseId,
              userId,
            },
          },
        });

        if (existingSeat && existingSeat.status === SeatStatus.ACTIVE) {
          throw new Error("Duplicate assignment: This user already has an active seat for this license.");
        }

        // 4. Fetch user details for audit logging and verify active status
        const user = await tx.user.findUnique({ where: { id: userId } });
        if (!user) {
          throw new Error("Target employee not found.");
        }

        if (!user.isActive) {
          throw new Error(`Cannot assign seat to "${user.name}": Account is deactivated.`);
        }

        // 5. Create or reactivate the seat
        let seat;
        if (existingSeat) {
          seat = await tx.licenseSeat.update({
            where: { id: existingSeat.id },
            data: {
              status: SeatStatus.ACTIVE,
              assignedAt: new Date(),
              notes: notes || null,
            },
          });
        } else {
          seat = await tx.licenseSeat.create({
            data: {
              licenseId,
              userId,
              assignedAt: new Date(),
              status: SeatStatus.ACTIVE,
              notes: notes || null,
            },
          });
        }

        // 6. Write AuditLog row on assign
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            action: AuditAction.ASSIGN,
            entityType: "LicenseSeat",
            entityId: seat.id,
            details: {
              licenseId,
              licenseName: license.name,
              userId: user.id,
              userName: user.name,
              userEmail: user.email,
              seatNumber: activeCount + 1,
              totalSeats: license.totalSeats,
              notes: notes || undefined,
            },
          },
        });

        return seat;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 15000,
        timeout: 20000,
      }
    );

    revalidatePath(`/licenses/${licenseId}`);
    revalidatePath("/licenses");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error: any) {
    return handleActionError(error, "Failed to assign seat");
  }
}

/**
 * Revoke seat action:
 * Deletes the junction row and writes an AuditLog row on revoke.
 */
export async function revokeSeat(seatId: string, notes?: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;
    const result = await prisma.$transaction(
      async (tx) => {
        const seat = await tx.licenseSeat.findUnique({
          where: { id: seatId },
          include: {
            license: true,
            user: true,
          },
        });

        if (!seat) {
          throw new Error("License seat allocation not found.");
        }

        // Delete the seat allocation
        await tx.licenseSeat.delete({ where: { id: seatId } });

        // Write AuditLog row on revoke
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            action: AuditAction.RETURN,
            entityType: "LicenseSeat",
            entityId: seatId,
            details: {
              licenseId: seat.licenseId,
              licenseName: seat.license.name,
              userId: seat.userId,
              userName: seat.user.name,
              userEmail: seat.user.email,
              revokedAt: new Date().toISOString(),
              notes: notes || undefined,
            },
          },
        });

        return { licenseId: seat.licenseId };
      },
      {
        maxWait: 15000,
        timeout: 20000,
      }
    );

    revalidatePath(`/licenses/${result.licenseId}`);
    revalidatePath("/licenses");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return handleActionError(error, "Failed to revoke seat");
  }
}

/**
 * Marks a license seat as used today (sets lastUsedAt to now).
 */
export async function markSeatUsedToday(seatId: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const seat = await prisma.licenseSeat.findUnique({
      where: { id: seatId },
      include: {
        license: true,
        user: true,
      },
    });

    if (!seat) {
      return { success: false, error: "License seat allocation not found." };
    }

    if (seat.status !== SeatStatus.ACTIVE) {
      return { success: false, error: "Cannot update usage on an inactive seat." };
    }

    const today = new Date();
    await prisma.licenseSeat.update({
      where: { id: seatId },
      data: {
        lastUsedAt: today,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action: AuditAction.UPDATE,
        entityType: "LicenseSeat",
        entityId: seat.id,
        details: {
          action: "MARK_USED_TODAY",
          licenseId: seat.licenseId,
          licenseName: seat.license.name,
          userId: seat.userId,
          userEmail: seat.user.email,
          userName: seat.user.name,
          lastUsedAt: today.toISOString(),
          message: `Marked seat on ${seat.license.name} used today for ${seat.user.name}`,
        },
      },
    });

    revalidatePath(`/licenses/${seat.licenseId}`);
    revalidatePath("/licenses");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return handleActionError(error, "Failed to mark seat as used today.");
  }
}

/**
 * Imports seat usage data from CSV for a SaaS license.
 * Updates lastUsedAt for matching active seats and returns a list of unmatched emails.
 */
export async function importSeatUsage(
  licenseId: string,
  rows: { userEmail: string; lastUsedDate: string }[]
) {
  try {
    const auth = await requireRole([UserRole.ADMIN, UserRole.IT_MANAGER]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    if (!Array.isArray(rows) || rows.length === 0) {
      return { success: false, error: "No usage data provided in CSV." };
    }

    // (3) Reject more than 1000 rows
    if (rows.length > 1000) {
      return { success: false, error: "Cannot import more than 1000 rows at a time." };
    }

    const license = await prisma.saaSLicense.findUnique({
      where: { id: licenseId },
      include: {
        seats: {
          where: { status: SeatStatus.ACTIVE },
          include: { user: true },
        },
      },
    });

    if (!license) {
      return { success: false, error: "SaaS license not found." };
    }

    // Map active seats by lowercase email
    const emailToSeatMap = new Map<string, (typeof license.seats)[0]>();
    for (const seat of license.seats) {
      if (seat.user?.email) {
        emailToSeatMap.set(seat.user.email.toLowerCase().trim(), seat);
      }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const now = new Date();
    const seatUpdates = new Map<string, { lastUsedAt: Date; email: string }>();
    const unmatchedEmails: string[] = [];
    let invalidCount = 0;
    const invalidRows: { row: number; error: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = i + 1;
      const email = row.userEmail?.trim();
      const rawDate = row.lastUsedDate?.trim();

      if (!email || !emailRegex.test(email)) {
        invalidCount++;
        invalidRows.push({ row: rowNumber, error: "Invalid email format" });
        continue;
      }

      if (!rawDate) {
        invalidCount++;
        invalidRows.push({ row: rowNumber, error: "Missing usage date" });
        continue;
      }

      const parsedDate = new Date(rawDate);
      if (isNaN(parsedDate.getTime())) {
        invalidCount++;
        invalidRows.push({ row: rowNumber, error: "Invalid date format" });
        continue;
      }

      // Reject dates in the future
      if (parsedDate > now) {
        invalidCount++;
        invalidRows.push({ row: rowNumber, error: "Date cannot be in the future" });
        continue;
      }

      const seat = emailToSeatMap.get(email.toLowerCase());
      if (seat) {
        const existing = seatUpdates.get(seat.id);
        if (!existing || parsedDate > existing.lastUsedAt) {
          seatUpdates.set(seat.id, { lastUsedAt: parsedDate, email });
        }
      } else {
        if (!unmatchedEmails.includes(email)) {
          unmatchedEmails.push(email);
        }
      }
    }

    await prisma.$transaction(
      async (tx) => {
        for (const [seatId, update] of Array.from(seatUpdates.entries())) {
          await tx.licenseSeat.update({
            where: { id: seatId },
            data: {
              lastUsedAt: update.lastUsedAt,
            },
          });
        }

        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            action: AuditAction.UPDATE,
            entityType: "LicenseSeat",
            entityId: license.id,
            details: {
              source: "USAGE_CSV_IMPORT",
              licenseId: license.id,
              licenseName: license.name,
              totalRows: rows.length,
              updatedCount: seatUpdates.size,
              unmatchedCount: unmatchedEmails.length,
              invalidCount,
              unmatchedEmails,
              message: `Imported usage CSV for ${license.name}: updated ${seatUpdates.size} seats (${unmatchedEmails.length} unmatched emails, ${invalidCount} invalid rows)`,
            },
          },
        });
      },
      {
        maxWait: 15000,
        timeout: 20000,
      }
    );

    revalidatePath(`/licenses/${licenseId}`);
    revalidatePath("/licenses");
    revalidatePath("/dashboard");

    return {
      success: true,
      data: {
        updated: seatUpdates.size,
        updatedCount: seatUpdates.size,
        unmatched: unmatchedEmails.length,
        unmatchedCount: unmatchedEmails.length,
        unmatchedEmails,
        invalid: invalidCount,
        invalidCount,
        invalidRows,
        totalSubmitted: rows.length,
      },
    };
  } catch (error: any) {
    return handleActionError(error, "Failed to import seat usage.");
  }
}
