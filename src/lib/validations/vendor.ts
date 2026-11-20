import { z } from "zod";

export const vendorFormSchema = z.object({
  name: z
    .string()
    .min(2, "Vendor name must be at least 2 characters")
    .max(100, "Vendor name cannot exceed 100 characters"),
  contactName: z.string().max(100).optional().nullable(),
  email: z
    .string()
    .email("Please provide a valid email address")
    .optional()
    .nullable()
    .or(z.literal("")),
  phone: z.string().max(30).optional().nullable(),
  website: z.string().max(150).optional().nullable(),
  address: z.string().max(255).optional().nullable(),
});

export type VendorFormValues = z.infer<typeof vendorFormSchema>;
