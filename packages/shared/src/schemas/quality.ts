import { z } from "zod";

export const createQualityCheckSchema = z.object({
  stoneId: z.string().min(1),
  imageUrl: z.string().url().optional(),
  notes: z.string().optional(),
});
export type CreateQualityCheckInput = z.infer<typeof createQualityCheckSchema>;
