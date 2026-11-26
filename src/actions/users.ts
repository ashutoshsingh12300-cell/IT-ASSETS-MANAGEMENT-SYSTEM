"use server";

import { prisma } from "@/lib/prisma";
import { AssetStatus, AuditAction, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/authz";
import { clearLoginAttempts } from "@/lib/auth";
import bcrypt from "bcryptjs";
import {
  createUserSchema,
  CreateUserFormValues,
  updateUserSchema,
  UpdateUserFormValues,
} from "@/lib/validations/user";

function generateSecureTempPassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz";
  const uppers = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const numbers = "23456789";
  const specials = "!@#$%^&*";

  const pick = (set: string) => set[Math.floor(Math.random() * set.length)];

  let pass = "";
  pass += pick(uppers);
  pass += pick(uppers);
  pass += pick(chars);
  pass += pick(chars);
  pass += pick(numbers);
  pass += pick(numbers);
  pass += pick(specials);
  pass += "9!";

  return pass;
}

/**
 * Creates a new user in the system (Admin only).
 * Sets mustChangePassword = true and returns the temporary password once.
 */
export async function createUser(input: CreateUserFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = createUserSchema.parse(input);
    const normalizedEmail = validated.email.trim().toLowerCase();

    // Check if email already exists
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return {
        success: false,
        error: `A user with email "${normalizedEmail}" already exists.`,
      };
    }

    const tempPassword = validated.temporaryPassword || generateSecureTempPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: validated.name.trim(),
          email: normalizedEmail,
          role: validated.role,
          departmentId: validated.departmentId || null,
          jobTitle: validated.jobTitle?.trim() || null,
          passwordHash,
          mustChangePassword: true,
          isActive: true,
        },
        include: {
          department: { select: { id: true, name: true, code: true } },
        },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.CREATE,
          entityType: "User",
          entityId: created.id,
          details: {
            name: created.name,
            email: created.email,
            role: created.role,
            jobTitle: created.jobTitle,
            departmentId: created.departmentId,
            departmentName: created.department?.name || null,
            mustChangePassword: true,
          },
        },
      });

      return created;
    });

    revalidatePath("/users");
    revalidatePath("/dashboard");

    return {
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        temporaryPassword: tempPassword,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to create user.",
    };
  }
}

/**
 * Updates a user's role, department, and job title (Admin only).
 * Guards: Admin cannot change their own role or demote the last active Admin.
 */
export async function updateUser(userId: string, input: UpdateUserFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = updateUserSchema.parse(input);

    const result = await prisma.$transaction(async (tx) => {
      const targetUser = await tx.user.findUnique({
        where: { id: userId },
        include: { department: true },
      });

      if (!targetUser) {
        throw new Error("User not found.");
      }

      // Safety Guard 1: Admin cannot change their own role
      if (userId === actor.id && validated.role !== actor.role) {
        throw new Error("Safety Guard: Administrators cannot modify their own role.");
      }

      // Safety Guard 2: Cannot demote the last active Admin
      if (
        targetUser.role === UserRole.ADMIN &&
        validated.role !== UserRole.ADMIN &&
        targetUser.isActive
      ) {
        const otherActiveAdmins = await tx.user.count({
          where: {
            role: UserRole.ADMIN,
            isActive: true,
            NOT: { id: userId },
          },
        });
        if (otherActiveAdmins === 0) {
          throw new Error(
            "Safety Guard: Cannot demote the last active Administrator. Another active Administrator must exist."
          );
        }
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          role: validated.role,
          departmentId: validated.departmentId || null,
          jobTitle: validated.jobTitle?.trim() || null,
        },
        include: {
          department: { select: { id: true, name: true, code: true } },
        },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.UPDATE,
          entityType: "User",
          entityId: userId,
          details: {
            name: targetUser.name,
            email: targetUser.email,
            oldRole: targetUser.role,
            newRole: updated.role,
            oldDepartmentId: targetUser.departmentId,
            newDepartmentId: updated.departmentId,
            oldJobTitle: targetUser.jobTitle,
            newJobTitle: updated.jobTitle,
          },
        },
      });

      return updated;
    });

    revalidatePath("/users");
    revalidatePath(`/users/${userId}`);
    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to update user.",
    };
  }
}

/**
 * Reactivates a deactivated user (Admin only).
 */
export async function reactivateUser(userId: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new Error("User not found.");
      }

      if (user.isActive) {
        throw new Error(`User "${user.name}" is already active.`);
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: { isActive: true },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.STATUS_CHANGE,
          entityType: "User",
          entityId: user.id,
          details: {
            event: "USER_REACTIVATED",
            name: user.name,
            email: user.email,
            previousStatus: "INACTIVE",
            newStatus: "ACTIVE",
          },
        },
      });

      return updated;
    });

    revalidatePath("/users");
    revalidatePath(`/users/${userId}`);
    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to reactivate user.",
    };
  }
}

/**
 * Deactivates an employee in one atomic transaction (Admin only):
 * 1. Returns all hardware assets to IN_STORAGE (clears assignedToId)
 * 2. Revokes all active SaaS license seats (deletes LicenseSeat rows)
 * 3. Records individual AuditLog entries for every asset and seat plus an overall offboarding log.
 */
export async function deactivateAndOffboardEmployee(
  userId: string,
  offboardingNotes?: string
) {
  try {
    const auth = await requireRole([UserRole.ADMIN]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    // Safety Guard: Cannot deactivate self
    if (userId === actor.id) {
      return {
        success: false,
        error: "Safety Guard: You cannot deactivate or offboard your own account.",
      };
    }
    const result = await prisma.$transaction(
      async (tx) => {
        // 1. Fetch user with assigned hardware and license seats
        const user = await tx.user.findUnique({
          where: { id: userId },
          include: {
            assignedAssets: true,
            licenseSeats: {
              include: { license: true },
            },
          },
        });

        if (!user) {
          throw new Error("Employee not found.");
        }

        // Safety Guard: Cannot offboard an already inactive user
        if (!user.isActive) {
          throw new Error(`Cannot offboard "${user.name}": Employee is already inactive/offboarded.`);
        }

        // Safety Guard: Cannot deactivate the last active Admin
        if (user.role === UserRole.ADMIN) {
          const otherActiveAdmins = await tx.user.count({
            where: {
              role: UserRole.ADMIN,
              isActive: true,
              NOT: { id: userId },
            },
          });
          if (otherActiveAdmins === 0) {
            throw new Error(
              "Safety Guard: Cannot deactivate the only active Administrator. Another active Administrator must exist."
            );
          }
        }

        const now = new Date();
        const returnedAssetsList: string[] = [];
        const revokedSeatsList: string[] = [];

        // 2. Return all assigned hardware assets in one transaction (preserve IN_MAINTENANCE status)
        for (const asset of user.assignedAssets) {
          const isMaintenance = asset.status === AssetStatus.IN_MAINTENANCE;
          const newStatus = isMaintenance ? AssetStatus.IN_MAINTENANCE : AssetStatus.IN_STORAGE;
          const newLocation = isMaintenance ? asset.location : "HQ IT Storage Locker B (Offboarded)";

          await tx.hardwareAsset.update({
            where: { id: asset.id },
            data: {
              assignedToId: null,
              assignedDate: null,
              status: newStatus,
              location: newLocation,
              notes: offboardingNotes
                ? `${asset.notes ? asset.notes + " | " : ""}Reclaimed via Offboarding: ${offboardingNotes}`
                : `${asset.notes ? asset.notes + " | " : ""}Reclaimed via Employee Offboarding`,
            },
          });

          // Write AuditLog row for asset return
          await tx.auditLog.create({
            data: {
              actorId: actor.id,
              action: AuditAction.RETURN,
              entityType: "HardwareAsset",
              entityId: asset.id,
              details: {
                assetTag: asset.assetTag,
                model: asset.model,
                offboardedUserId: user.id,
                offboardedUserName: user.name,
                offboardedUserEmail: user.email,
                reason: "Employee Offboarding Deactivation",
                notes: offboardingNotes || undefined,
                timestamp: now.toISOString(),
              },
            },
          });

          returnedAssetsList.push(asset.assetTag);
        }

        // 3. Revoke all active license seats in the same transaction
        for (const seat of user.licenseSeats) {
          await tx.licenseSeat.delete({
            where: { id: seat.id },
          });

          // Write AuditLog row for seat revocation
          await tx.auditLog.create({
            data: {
              actorId: actor.id,
              action: AuditAction.RETURN,
              entityType: "LicenseSeat",
              entityId: seat.id,
              details: {
                licenseId: seat.licenseId,
                licenseName: seat.license.name,
                offboardedUserId: user.id,
                offboardedUserName: user.name,
                offboardedUserEmail: user.email,
                reason: "Employee Offboarding Deactivation",
                notes: offboardingNotes || undefined,
                timestamp: now.toISOString(),
              },
            },
          });

          revokedSeatsList.push(seat.license.name);
        }

        // 4. Deactivate the user account
        await tx.user.update({
          where: { id: user.id },
          data: { isActive: false },
        });

        // 5. Record high-level user offboarding AuditLog row
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            action: AuditAction.STATUS_CHANGE,
            entityType: "User",
            entityId: user.id,
            details: {
              event: "EMPLOYEE_OFFBOARDING_COMPLETED",
              offboardedUserName: user.name,
              offboardedUserEmail: user.email,
              returnedAssetsCount: returnedAssetsList.length,
              returnedAssets: returnedAssetsList,
              revokedSeatsCount: revokedSeatsList.length,
              revokedSeats: revokedSeatsList,
              notes: offboardingNotes || undefined,
              timestamp: now.toISOString(),
            },
          },
        });

        return {
          userName: user.name,
          returnedAssetsCount: returnedAssetsList.length,
          revokedSeatsCount: revokedSeatsList.length,
        };
      },
      {
        maxWait: 15000,
        timeout: 20000,
      }
    );

    revalidatePath("/users");
    revalidatePath(`/users/${userId}`);
    revalidatePath("/assets");
    revalidatePath("/licenses");
    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to offboard employee.",
    };
  }
}

/**
 * Resets a user's password (Admin only).
 * Generates a secure temporary password, sets mustChangePassword = true,
 * clears failed login attempts, and records an AuditLog without storing the password.
 */
export async function resetUserPassword(userId: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    if (actor.id === userId) {
      return {
        success: false,
        error: "Administrators cannot reset their own password via administrative reset. Please use the Account Security settings.",
      };
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    if (!targetUser) {
      return { success: false, error: "User account not found." };
    }

    const tempPassword = generateSecureTempPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          passwordHash,
          mustChangePassword: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.UPDATE,
          entityType: "User",
          entityId: userId,
          details: {
            event: "ADMIN_PASSWORD_RESET",
            targetUserId: userId,
            targetEmail: targetUser.email,
            targetName: targetUser.name,
            targetRole: targetUser.role,
            mustChangePassword: true,
            timestamp: new Date().toISOString(),
          },
        },
      });
    });

    // Clear failed login counter for this email
    clearLoginAttempts(targetUser.email);

    revalidatePath("/users");
    revalidatePath(`/users/${userId}`);

    return {
      success: true,
      data: {
        userId: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        temporaryPassword: tempPassword,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to reset user password.",
    };
  }
}
