import { z } from "zod";
import { UserRole } from "@prisma/client";

export const createUserSchema = z.object({
  name: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name cannot exceed 100 characters"),
  email: z
    .string()
    .email("Please provide a valid email address")
    .toLowerCase(),
  role: z.nativeEnum(UserRole),
  departmentId: z.string().optional().nullable(),
  jobTitle: z.string().max(100).optional().nullable(),
  temporaryPassword: z.string().min(8, "Password must be at least 8 characters").optional(),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  role: z.nativeEnum(UserRole),
  departmentId: z.string().optional().nullable(),
  jobTitle: z.string().max(100).optional().nullable(),
});

export type UpdateUserFormValues = z.infer<typeof updateUserSchema>;
