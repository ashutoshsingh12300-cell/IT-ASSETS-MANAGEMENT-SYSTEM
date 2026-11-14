import { z } from "zod";
import { BillingCycle, LicenseStatus } from "@prisma/client";

export const licenseFormSchema = z.object({
  name: z
    .string()
    .min(2, "License name must be at least 2 characters")
    .max(100, "License name too long")
    .trim(),
  category: z
    .string()
    .max(50, "Category too long")
    .optional()
    .nullable(),
  licenseKey: z
    .string()
    .max(100)
    .optional()
    .nullable(),
  billingCycle: z.nativeEnum(BillingCycle, {
    message: "Select a valid billing cycle",
  }),
  costPerCycle: z.coerce
    .number()
    .min(0, "Cost per cycle must be zero or positive"),
  renewalDate: z.string().min(1, "Renewal date is required"),
  totalSeats: z.coerce
    .number()
    .int("Total seats must be a whole number")
    .min(1, "Total seats must be at least 1"),
  status: z.nativeEnum(LicenseStatus, {
    message: "Select a valid status",
  }),
  vendorId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
});

export type LicenseFormValues = z.infer<typeof licenseFormSchema>;

export const assignSeatSchema = z.object({
  licenseId: z.string().min(1, "License ID is required"),
  userId: z.string().min(1, "User ID is required"),
  notes: z.string().max(200).optional().nullable(),
});

export type AssignSeatValues = z.infer<typeof assignSeatSchema>;

// Helper calculation functions
export function calculateMonthlyCost(
  costPerCycle: number,
  billingCycle: BillingCycle
): number {
  switch (billingCycle) {
    case BillingCycle.MONTHLY:
      return costPerCycle;
    case BillingCycle.QUARTERLY:
      return costPerCycle / 3;
    case BillingCycle.ANNUAL:
      return costPerCycle / 12;
    default:
      return costPerCycle;
  }
}

export function getDaysUntilRenewal(renewalDate: Date | string): number {
  const target = new Date(renewalDate).getTime();
  const now = new Date().getTime();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export function isExpiringSoon(renewalDate: Date | string): boolean {
  const days = getDaysUntilRenewal(renewalDate);
  return days <= 30 && days >= 0;
}
