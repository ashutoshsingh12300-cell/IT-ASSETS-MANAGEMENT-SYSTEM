import { z } from "zod";

export const departmentFormSchema = z.object({
  name: z
    .string()
    .min(2, "Department name must be at least 2 characters")
    .max(100, "Department name cannot exceed 100 characters"),
  code: z
    .string()
    .min(1, "Department code is required")
    .max(20, "Department code cannot exceed 20 characters")
    .transform((val) => val.trim().toUpperCase()),
  costCenter: z.string().max(50).optional().nullable(),
  monthlyBudget: z.coerce
    .number()
    .min(0, "Monthly budget must be 0 or greater"),
});

export type DepartmentFormValues = z.infer<typeof departmentFormSchema>;
