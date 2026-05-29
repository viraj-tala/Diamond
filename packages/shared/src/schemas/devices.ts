import { z } from "zod";

export const createDeviceSchema = z.object({
  name: z.string().min(1).max(80),
  location: z.string().max(120).optional(),
});
export type CreateDeviceInput = z.infer<typeof createDeviceSchema>;
