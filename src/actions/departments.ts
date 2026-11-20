"use server";

import { prisma } from "@/lib/prisma";
import { AuditAction, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/authz";
import {
  departmentFormSchema,
  DepartmentFormValues,
} from "@/lib/validations/department";

export async function createDepartment(input: DepartmentFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = departmentFormSchema.parse(input);

    // Check unique name and code
    const existing = await prisma.department.findFirst({
      where: {
        OR: [
          { name: { equals: validated.name.trim(), mode: "insensitive" } },
          { code: { equals: validated.code.trim(), mode: "insensitive" } },
        ],
      },
    });

    if (existing) {
      if (existing.name.toLowerCase() === validated.name.trim().toLowerCase()) {
        return {
          success: false,
          error: `A department with name "${validated.name}" already exists.`,
        };
      }
      return {
        success: false,
        error: `A department with code "${validated.code}" already exists.`,
      };
    }

    const department = await prisma.$transaction(async (tx) => {
      const created = await tx.department.create({
        data: {
          name: validated.name.trim(),
          code: validated.code.trim().toUpperCase(),
          costCenter: validated.costCenter?.trim() || null,
          monthlyBudget: validated.monthlyBudget,
        },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.CREATE,
          entityType: "Department",
          entityId: created.id,
          details: {
            name: created.name,
            code: created.code,
            costCenter: created.costCenter,
            monthlyBudget: Number(created.monthlyBudget),
          },
        },
      });

      return created;
    });

    revalidatePath("/departments");
    revalidatePath("/assets");
    revalidatePath("/licenses");
    revalidatePath("/users");
    revalidatePath("/dashboard");

    return { success: true, data: department };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to create department.",
    };
  }
}

export async function updateDepartment(id: string, input: DepartmentFormValues) {
  try {
    const auth = await requireRole([UserRole.ADMIN]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const validated = departmentFormSchema.parse(input);

    const result = await prisma.$transaction(async (tx) => {
      const existingDept = await tx.department.findUnique({
        where: { id },
      });
      if (!existingDept) {
        throw new Error("Department not found.");
      }

      // Check unique conflicts with other departments
      const conflict = await tx.department.findFirst({
        where: {
          NOT: { id },
          OR: [
            { name: { equals: validated.name.trim(), mode: "insensitive" } },
            { code: { equals: validated.code.trim(), mode: "insensitive" } },
          ],
        },
      });

      if (conflict) {
        if (conflict.name.toLowerCase() === validated.name.trim().toLowerCase()) {
          throw new Error(`Another department with name "${validated.name}" already exists.`);
        }
        throw new Error(`Another department with code "${validated.code}" already exists.`);
      }

      const updated = await tx.department.update({
        where: { id },
        data: {
          name: validated.name.trim(),
          code: validated.code.trim().toUpperCase(),
          costCenter: validated.costCenter?.trim() || null,
          monthlyBudget: validated.monthlyBudget,
        },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.UPDATE,
          entityType: "Department",
          entityId: id,
          details: {
            oldName: existingDept.name,
            newName: updated.name,
            oldCode: existingDept.code,
            newCode: updated.code,
            oldMonthlyBudget: Number(existingDept.monthlyBudget),
            newMonthlyBudget: Number(updated.monthlyBudget),
            oldCostCenter: existingDept.costCenter,
            newCostCenter: updated.costCenter,
          },
        },
      });

      return updated;
    });

    revalidatePath("/departments");
    revalidatePath("/assets");
    revalidatePath("/licenses");
    revalidatePath("/users");
    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to update department.",
    };
  }
}

export async function deleteDepartment(id: string) {
  try {
    const auth = await requireRole([UserRole.ADMIN]);
    if (!auth.success) {
      return { success: false, error: auth.error };
    }
    const actor = auth.user;

    const result = await prisma.$transaction(async (tx) => {
      const dept = await tx.department.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              users: true,
              hardwareAssets: true,
              saasLicenses: true,
            },
          },
        },
      });

      if (!dept) {
        throw new Error("Department not found.");
      }

      const { users, hardwareAssets, saasLicenses } = dept._count;
      if (users > 0 || hardwareAssets > 0 || saasLicenses > 0) {
        throw new Error(
          `Cannot delete department "${dept.name}": It is currently referenced by ${users} user(s), ${hardwareAssets} hardware asset(s), and ${saasLicenses} SaaS license(s). Reassign them first.`
        );
      }

      await tx.department.delete({
        where: { id },
      });

      // Write AuditLog
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: AuditAction.DELETE,
          entityType: "Department",
          entityId: id,
          details: {
            name: dept.name,
            code: dept.code,
            monthlyBudget: Number(dept.monthlyBudget),
          },
        },
      });

      return { id, name: dept.name };
    });

    revalidatePath("/departments");
    revalidatePath("/assets");
    revalidatePath("/licenses");
    revalidatePath("/users");
    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to delete department.",
    };
  }
}
