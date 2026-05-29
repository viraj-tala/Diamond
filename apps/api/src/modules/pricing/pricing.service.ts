import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq } from "drizzle-orm";
import { pricePoints, type Database } from "@diamond/db";
import type {
  CreatePricePointInput,
  PricePointsResponse,
  PricingQuery,
} from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import { caratBucket } from "./carat-bucket";

@Injectable()
export class PricingService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async query(filters: PricingQuery): Promise<PricePointsResponse> {
    const bucket = caratBucket(filters.carat);
    const points = await this.db
      .select()
      .from(pricePoints)
      .where(
        and(
          eq(pricePoints.shape, filters.shape),
          eq(pricePoints.color, filters.color),
          eq(pricePoints.clarity, filters.clarity),
          eq(pricePoints.caratBucket, bucket),
        ),
      )
      .orderBy(asc(pricePoints.recordedAt));

    return {
      bucket,
      points: points.map((p) => ({
        id: p.id,
        shape: p.shape,
        caratBucket: p.caratBucket,
        color: p.color,
        clarity: p.clarity,
        source: p.source,
        pricePerCt: p.pricePerCt,
        recordedAt: p.recordedAt.toISOString(),
      })),
    };
  }

  async create(dto: CreatePricePointInput): Promise<{ ok: true }> {
    await this.db.insert(pricePoints).values(dto);
    return { ok: true };
  }
}
