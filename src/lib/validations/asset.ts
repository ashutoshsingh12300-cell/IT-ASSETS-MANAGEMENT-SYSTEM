import { z } from "zod";
import { AssetType, AssetStatus } from "@prisma/client";

export const assetFormSchema = z.object({
  assetTag: z
    .string()
    .min(3, "Asset tag must be at least 3 characters")
    .max(50, "Asset tag too long")
    .trim(),
  serialNumber: z
    .string()
    .min(3, "Serial number must be at least 3 characters")
    .max(100, "Serial number too long")
    .trim(),
  model: z
    .string()
    .min(2, "Model must be at least 2 characters")
    .max(100, "Model name too long")
    .trim(),
  type: z.nativeEnum(AssetType, {
    message: "Please select a valid asset type",
  }),
  status: z.nativeEnum(AssetStatus, {
    message: "Please select a valid status",
  }),
  purchaseCost: z.coerce
    .number()
    .min(0, "Purchase cost must be zero or positive"),
  purchaseDate: z.string().min(1, "Purchase date is required"),
  warrantyExpires: z.string().optional().nullable(),
  location: z
    .string()
    .min(2, "Location must be at least 2 characters")
    .max(100)
    .default("HQ IT Storage"),
  vendorId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export type AssetFormValues = z.infer<typeof assetFormSchema>;
