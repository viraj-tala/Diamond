import { z } from "zod";

export const scanSchema = z.object({
  code: z.string().min(1),
  weightAfter: z.number().positive().optional(),
  workerId: z.string().nullable().optional(),
  notes: z.string().optional(),
  clientEventId: z.string().min(1).max(128).optional(),
});
export type ScanInput = z.infer<typeof scanSchema>;
