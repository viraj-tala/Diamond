import { z } from "zod";
import { JOB_TYPES } from "../constants";

export const createJobOrderSchema = z.object({
  orderCode: z.string().min(1),
  vendorId: z.string().min(1),
  jobType: z.enum(JOB_TYPES),
  ratePerCt: z.number().min(0).default(0),
  stoneIds: z.array(z.string()).min(1),
});
export type CreateJobOrderInput = z.infer<typeof createJobOrderSchema>;

export const createVendorSchema = z.object({
  name: z.string().min(1),
  contact: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
});
export type CreateVendorInput = z.infer<typeof createVendorSchema>;

export const returnOrderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string(),
        stoneId: z.string(),
        returnWeightCt: z.number().min(0),
      }),
    )
    .min(1),
});
export type ReturnOrderInput = z.infer<typeof returnOrderSchema>;

export const markPaidSchema = z.object({
  paid: z.boolean(),
});
export type MarkPaidInput = z.infer<typeof markPaidSchema>;
