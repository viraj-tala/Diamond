import { Inject, Injectable } from "@nestjs/common";
import { count, desc, eq, inArray, ne, sum } from "drizzle-orm";
import {
  inventoryItems,
  qualityChecks,
  roughStones,
  stones,
  traceEvents,
  workers,
  type Database,
} from "@diamond/db";
import type { DashboardResponse, LiveEvent } from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";

const FEED_EVENT_TYPES = [
  "RECEIVED",
  "STAGE_SAWING",
  "STAGE_BRUTING",
  "STAGE_POLISHING",
  "STAGE_QC",
  "STAGE_CERTIFICATION",
  "COMPLETED",
  "QC_INSPECTED",
  "REWORK_REGRESSED",
];

@Injectable()
export class DashboardService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async stats(): Promise<DashboardResponse> {
    const [
      [roughRow],
      [stoneRow],
      [activeRow],
      [inventoryAgg],
      [workerRow],
      qcStats,
      recentInventory,
      recentEvents,
    ] = await Promise.all([
      this.db.select({ c: count() }).from(roughStones),
      this.db.select({ c: count() }).from(stones),
      this.db.select({ c: count() }).from(stones).where(ne(stones.currentStage, "COMPLETED")),
      this.db
        .select({
          c: count(),
          totalPrice: sum(inventoryItems.totalPrice),
          caratWeight: sum(inventoryItems.caratWeight),
        })
        .from(inventoryItems)
        .where(inArray(inventoryItems.status, ["IN_STOCK", "LISTED", "RESERVED"])),
      this.db.select({ c: count() }).from(workers),
      this.db
        .select({ recommendation: qualityChecks.recommendation, c: count() })
        .from(qualityChecks)
        .groupBy(qualityChecks.recommendation),
      this.db.query.inventoryItems.findMany({
        limit: 5,
        orderBy: [desc(inventoryItems.createdAt)],
      }),
      this.recentLiveEvents(8),
    ]);

    const getQc = (k: string) => qcStats.find((q) => q.recommendation === k)?.c ?? 0;

    return {
      stats: {
        rough: roughRow.c,
        totalStones: stoneRow.c,
        active: activeRow.c,
        inventory: {
          count: inventoryAgg?.c ?? 0,
          totalPrice: Number(inventoryAgg?.totalPrice ?? 0),
          caratWeight: Number(inventoryAgg?.caratWeight ?? 0),
        },
        workers: workerRow.c,
        qc: { pass: getQc("PASS"), rework: getQc("REWORK"), reject: getQc("REJECT") },
      },
      recentInventory: recentInventory.map((i) => ({
        id: i.id,
        sku: i.sku,
        shape: i.shape,
        caratWeight: i.caratWeight,
        color: i.color,
        clarity: i.clarity,
        totalPrice: i.totalPrice,
      })),
      recentEvents,
    };
  }

  /** Convert the most recent audit-chain events into LiveEvent shape for feed hydration. */
  private async recentLiveEvents(limit: number): Promise<LiveEvent[]> {
    const rows = await this.db
      .select({
        eventType: traceEvents.eventType,
        actor: traceEvents.actor,
        metadata: traceEvents.metadata,
        recordedAt: traceEvents.recordedAt,
        stoneId: traceEvents.stoneId,
        qrCode: stones.qrCode,
      })
      .from(traceEvents)
      .innerJoin(stones, eq(stones.id, traceEvents.stoneId))
      .where(inArray(traceEvents.eventType, FEED_EVENT_TYPES))
      .orderBy(desc(traceEvents.recordedAt))
      .limit(limit);

    return rows
      .map((row): LiveEvent | null => {
        const ts = row.recordedAt.toISOString();
        let meta: Record<string, unknown> = {};
        if (row.metadata) {
          try {
            meta = JSON.parse(row.metadata) as Record<string, unknown>;
          } catch {
            /* malformed metadata */
          }
        }

        if (row.eventType === "RECEIVED") {
          return {
            type: "stone:created",
            stoneId: row.stoneId,
            qrCode: row.qrCode,
            startWeightCt: Number(meta.startWeightCt ?? 0),
            actor: row.actor,
            ts,
          };
        }
        if (row.eventType === "QC_INSPECTED") {
          const rec = meta.recommendation;
          const recommendation =
            rec === "PASS" || rec === "REWORK" || rec === "REJECT" ? rec : "PASS";
          return {
            type: "qc:inspected",
            stoneId: row.stoneId,
            qrCode: row.qrCode,
            recommendation,
            score: Number(meta.score ?? 0),
            ts,
          };
        }
        if (row.eventType === "REWORK_REGRESSED") {
          return {
            type: "stone:rework",
            stoneId: row.stoneId,
            qrCode: row.qrCode,
            fromStage: String(meta.fromStage ?? ""),
            reworkCount: Number(meta.reworkCount ?? 1),
            score: Number(meta.score ?? 0),
            actor: row.actor,
            ts,
          };
        }
        return {
          type: "stone:advanced",
          stoneId: row.stoneId,
          qrCode: row.qrCode,
          from: String(meta.from ?? ""),
          to: String(meta.to ?? ""),
          weightAfter: Number(meta.weightAfter ?? 0),
          lossCt: Number(meta.lossCt ?? 0),
          actor: row.actor,
          ts,
        };
      })
      .filter((e): e is LiveEvent => e !== null);
  }
}
