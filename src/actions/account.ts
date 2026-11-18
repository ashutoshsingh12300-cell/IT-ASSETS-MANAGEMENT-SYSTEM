"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuditAction } from "@prisma/client";
import { getSessionUser } from "@/lib/authz";

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export async function changePassword(data: ChangePasswordValues) {
  try {
    const auth = await getSessionUser();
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
