"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { AuditAction } from "@prisma/client";
import { getSessionUser } from "@/lib/authz";
import { changePasswordSchema, ChangePasswordValues } from "@/lib/validations/account";

export async function changePassword(data: ChangePasswordValues) {
  try {
    const auth = await getSessionUser({ allowPasswordChange: true });
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = changePasswordSchema.parse(data);

    const user = await prisma.user.findUnique({
      where: { id: actor.id },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
      },
    });

    if (!user) {
      return { success: false, error: "User not found" };
    }

    const isCurrentValid = await bcrypt.compare(
      validated.currentPassword,
      user.passwordHash
    );
    if (!isCurrentValid) {
      return { success: false, error: "Current password is incorrect." };
    }

    const isSamePassword = await bcrypt.compare(
      validated.newPassword,
      user.passwordHash
    );
    if (isSamePassword) {
      return {
        success: false,
        error: "New password must be different from current password.",
      };
    }

    const newPasswordHash = await bcrypt.hash(validated.newPassword, 10);

    await prisma.user.update({
      where: { id: actor.id },
      data: {
        passwordHash: newPasswordHash,
        mustChangePassword: false,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action: AuditAction.UPDATE,
        entityType: "User",
        entityId: actor.id,
        details: {
          event: "PASSWORD_CHANGED",
          clearedMustChangePassword: true,
          timestamp: new Date().toISOString(),
        },
      },
    });

    return { success: true, message: "Your password has been changed successfully." };
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map((i) => i.message).join(", ");
      return { success: false, error: messages };
    }
    return {
      success: false,
      error: error?.message || "An unexpected error occurred while changing password.",
    };
  }
}
