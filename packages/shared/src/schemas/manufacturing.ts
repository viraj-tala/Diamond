import { z } from "zod";
import { STAGES } from "../constants";

export const createStoneSchema = z.object({
  qrCode: z.string().min(1).max(64).trim(),
  rfidTag: z.string().min(1).max(64).trim().nullable().optional(),
  roughStoneId: z.string().nullable().optional(),
  startWeightCt: z.number().positive(),
  notes: z.string().optional(),
});
export type CreateStoneInput = z.infer<typeof createStoneSchema>;

export const advanceStoneSchema = z.object({
  weightAfter: z.number().positive(),
  workerId: z.string().nullable().optional(),
  notes: z.string().optional(),
});
export type AdvanceStoneInput = z.infer<typeof advanceStoneSchema>;

export const listStonesQuerySchema = z.object({
  stage: z.enum(STAGES).optional(),
  q: z.string().trim().min(1).optional(),
});
export type ListStonesQuery = z.infer<typeof listStonesQuerySchema>;
