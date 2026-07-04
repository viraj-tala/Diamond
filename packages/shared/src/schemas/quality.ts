import { z } from "zod";

// data:image/... or a raw base64 blob. Capped to keep JSON bodies sane;
// the /quality/scan UI compresses phone photos below this limit.
const imageBase64Schema = z
  .string()
  .min(32, "imageBase64 is too short to be an image")
  .max(6_000_000, "imageBase64 exceeds the 6MB payload limit")
  .regex(
    /^(data:image\/(jpeg|jpg|png|webp|gif);base64,)?[A-Za-z0-9+/=\s]+$/,
    "imageBase64 must be a base64 string, optionally prefixed with a data URL",
  );

export const createQualityCheckSchema = z.object({
  stoneId: z.string().min(1),
  imageUrl: z.string().url().optional(),
  imageBase64: imageBase64Schema.optional(),
  notes: z.string().optional(),
  /** Freeform context, typically the current session's tray/lot label. */
  sessionLabel: z.string().max(200).optional(),
});
export type CreateQualityCheckInput = z.infer<typeof createQualityCheckSchema>;
