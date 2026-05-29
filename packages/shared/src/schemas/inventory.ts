import { z } from "zod";
import { INVENTORY_STATUSES } from "../constants";

export const createInventoryItemSchema = z.object({
  sku: z.string().min(1),
  shape: z.string().min(1),
  caratWeight: z.number().positive(),
  color: z.string().min(1),
  clarity: z.string().min(1),
  pricePerCt: z.number().min(0),
  certBody: z.string().optional(),
  certificateNo: z.string().optional(),
  imageUrl: z.string().url().optional(),
  videoUrl: z.string().url().optional(),
  location: z.string().optional(),
  stoneId: z.string().optional(),
});
export type CreateInventoryItemInput = z.infer<typeof createInventoryItemSchema>;

export const inventoryQuerySchema = z.object({
  shape: z.string().optional(),
  color: z.string().optional(),
  clarity: z.string().optional(),
  status: z.enum(INVENTORY_STATUSES).optional(),
  caratMin: z.coerce.number().optional(),
  caratMax: z.coerce.number().optional(),
});
export type InventoryQuery = z.infer<typeof inventoryQuerySchema>;

export const updateInventoryStatusSchema = z.object({
  status: z.enum(INVENTORY_STATUSES),
});
export type UpdateInventoryStatusInput = z.infer<typeof updateInventoryStatusSchema>;

export const createListingSchema = z.object({
  listPrice: z.number().min(0),
  description: z.string().optional(),
});
export type CreateListingInput = z.infer<typeof createListingSchema>;
