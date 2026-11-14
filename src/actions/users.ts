"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AssetStatus, AuditAction, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";

async function requireAuthorizedUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Error("Unauthorized: Please sign in");
  }
  const role = session.user.role;
  if (role !== "ADMIN" && role !== "IT_MANAGER") {
    throw new Error("Forbidden: Admin or IT Manager role required");
  }
  return session.user;
}

/**
 * Deactivates an employee in one atomic transaction:
 * 1. Returns all hardware assets to IN_STORAGE (clears assignedToId)
 * 2. Revokes all active SaaS license seats (deletes LicenseSeat rows)
 * 3. Records individual AuditLog entries for every asset and seat plus an overall offboarding log.
 */
export async function deactivateAndOffboardEmployee(
  userId: string,
  offboardingNotes?: string
) {
  const actor = await requireAuthorizedUser();

  // Safety Guard: Cannot deactivate self
  if (userId === actor.id) {
    return {
      success: false,
      error: "Safety Guard: You cannot deactivate or offboard your own account.",
    };
  }

  try {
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
