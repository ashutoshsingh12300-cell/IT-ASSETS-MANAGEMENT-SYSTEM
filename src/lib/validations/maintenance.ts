import { z } from "zod";
import { MaintenanceStatus, MaintenanceType } from "@prisma/client";

export const maintenanceFormSchema = z.object({
  assetId: z.string().min(1, "Asset is required"),
  title: z.string().min(3, "Title must be at least 3 characters").max(120),
  description: z.string().min(5, "Description must be at least 5 characters"),
  type: z.nativeEnum(MaintenanceType),
  cost: z.coerce.number().min(0, "Cost must be a positive number").optional().nullable(),
  startDate: z.string().min(1, "Start date is required"),
  performedById: z.string().optional().nullable(),
});

export type MaintenanceFormValues = z.infer<typeof maintenanceFormSchema>;

export const employeeReportSchema = z.object({
  assetId: z.string().min(1, "Asset is required"),
  title: z.string().min(3, "Issue summary must be at least 3 characters").max(120),
  description: z.string().min(5, "Please describe the problem in detail (at least 5 characters)"),
  type: z.nativeEnum(MaintenanceType).default(MaintenanceType.REPAIR),
});

export type EmployeeReportValues = z.infer<typeof employeeReportSchema>;

export const updateMaintenanceStatusSchema = z.object({
  status: z.nativeEnum(MaintenanceStatus),
  cost: z.coerce.number().min(0).optional().nullable(),
  completionNotes: z.string().optional().nullable(),
});

export type UpdateMaintenanceStatusValues = z.infer<typeof updateMaintenanceStatusSchema>;
