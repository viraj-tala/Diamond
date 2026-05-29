import { z } from "zod";

export const createRoughSchema = z.object({
  code: z.string().min(1).max(64).trim(),
  weightCt: z.number().positive(),
  color: z.string().min(1),
  clarity: z.string().min(1),
  shape: z.string().min(1),
  costPerCt: z.number().min(0),
  notes: z.string().optional(),
});
export type CreateRoughInput = z.infer<typeof createRoughSchema>;

export const selectPlanSchema = z.object({
  planId: z.string().min(1),
});
export type SelectPlanInput = z.infer<typeof selectPlanSchema>;
