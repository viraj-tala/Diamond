import { z } from "zod";

export const PRICE_SOURCES = ["RAPAPORT", "IDEX", "MANUAL"] as const;
export type PriceSource = (typeof PRICE_SOURCES)[number];

export const createPricePointSchema = z.object({
  shape: z.string().min(1),
  caratBucket: z.string().min(1),
  color: z.string().min(1),
  clarity: z.string().min(1),
  source: z.enum(PRICE_SOURCES),
  pricePerCt: z.number().min(0),
});
export type CreatePricePointInput = z.infer<typeof createPricePointSchema>;

export const pricingQuerySchema = z.object({
  shape: z.string().default("ROUND"),
  color: z.string().default("G"),
  clarity: z.string().default("VS1"),
  carat: z.coerce.number().positive().default(1.0),
});
export type PricingQuery = z.infer<typeof pricingQuerySchema>;
