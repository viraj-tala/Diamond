import crypto from "node:crypto";
import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, count, desc, eq, isNull, ne } from "drizzle-orm";
import { qualityChecks, stageEvents, stones, type Database } from "@diamond/db";
import {
  STAGE_ORDER,
  type AuthUser,
  type CreateQualityCheckInput,
  type InspectionResult,
  type QcCandidatesResponse,
  type QcResult,
  type QualityListResponse,
  type Stage,
} from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import { TraceService } from "../traceability/trace.service";
import { EventsService } from "../events/events.service";
import { VisionService } from "./vision.service";

function parseDefects(raw: string | null): string[] {
  try {
    return JSON.parse(raw ?? "[]") as string[];
  } catch {
    return [];
  }
}

@Injectable()
export class QualityService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly trace: TraceService,
    private readonly events: EventsService,
    private readonly vision: VisionService,
  ) {}

  async list(): Promise<QualityListResponse> {
    const [checks, stats] = await Promise.all([
      this.db.query.qualityChecks.findMany({
        orderBy: [desc(qualityChecks.createdAt)],
        limit: 100,
        with: {
          stone: { columns: { qrCode: true } },
          inspector: { columns: { name: true } },
        },
      }),
      this.db
        .select({ recommendation: qualityChecks.recommendation, c: count() })
        .from(qualityChecks)
        .groupBy(qualityChecks.recommendation),
    ]);

    const counts: Record<QcResult, number> = { PASS: 0, REWORK: 0, REJECT: 0 };
    for (const s of stats) counts[s.recommendation as QcResult] = Number(s.c);

    return {
      items: checks.map((c) => ({
        id: c.id,
        stoneQrCode: c.stone.qrCode,
        inspectorName: c.inspector.name,
        defects: parseDefects(c.defectsFound),
        defectCount: c.defectCount,
        overallScore: c.overallScore,
        recommendation: c.recommendation as QcResult,
        createdAt: c.createdAt.toISOString(),
      })),
      counts,
    };
  }

  async candidates(): Promise<QcCandidatesResponse> {
    // Anything past PLANNING can be inspected.
    const rows = await this.db
      .select({
        id: stones.id,
        qrCode: stones.qrCode,
        currentStage: stones.currentStage,
        currentWeightCt: stones.currentWeightCt,
      })
      .from(stones)
      .where(ne(stones.currentStage, "PLANNING"))
      .orderBy(desc(stones.updatedAt))
      .limit(200);
    return { items: rows };
  }

  async inspect(dto: CreateQualityCheckInput, inspector: AuthUser): Promise<InspectionResult> {
    const [stone] = await this.db
      .select({
        id: stones.id,
        qrCode: stones.qrCode,
        currentStage: stones.currentStage,
        currentWeightCt: stones.currentWeightCt,
        reworkCount: stones.reworkCount,
      })
      .from(stones)
      .where(eq(stones.id, dto.stoneId))
      .limit(1);
    if (!stone) throw new NotFoundException("Stone not found");

    const context = [
      `Stone stage: ${stone.currentStage}`,
      `Current weight: ${stone.currentWeightCt.toFixed(2)} ct`,
      dto.sessionLabel ? `Session: ${dto.sessionLabel}` : null,
      dto.notes ? `Inspector notes: ${dto.notes}` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    // Seed for the stub-fallback path. Derived from the image content so the
    // same photo always produces the same stub verdict — no more "why did
    // scoring change on rescan" surprises when the real provider is down.
    const seed = dto.imageBase64
      ? crypto.createHash("sha256").update(dto.imageBase64).digest("hex")
      : dto.imageUrl ?? dto.stoneId;

    const result = await this.vision.analyze({
      imageBase64: dto.imageBase64,
      imageUrl: dto.imageUrl,
      context,
      seed,
    });

    const [qc] = await this.db
      .insert(qualityChecks)
      .values({
        stoneId: dto.stoneId,
        inspectorId: inspector.id,
        imageUrl: dto.imageUrl,
        defectsFound: JSON.stringify(result.defects),
        defectCount: result.defectCount,
        overallScore: result.overallScore,
        recommendation: result.recommendation,
        notes: dto.notes,
      })
      .returning({ id: qualityChecks.id });

    await this.trace.record({
      stoneId: dto.stoneId,
      eventType: "QC_INSPECTED",
      actor: inspector.name,
      metadata: {
        score: result.overallScore,
        recommendation: result.recommendation,
        defects: result.defects,
      },
    });

    this.events.emit({
      type: "qc:inspected",
      stoneId: dto.stoneId,
      qrCode: stone.qrCode,
      recommendation: result.recommendation,
      score: result.overallScore,
    });

    // REWORK regression: if QC says REWORK and the stone is at/past POLISHING,
    // send it back to POLISHING and bump its rework counter.
    let newReworkCount = stone.reworkCount;
    let regressedFrom: string | null = null;
    if (result.recommendation === "REWORK") {
      const fromIdx = STAGE_ORDER[stone.currentStage as Stage];
      if (fromIdx >= STAGE_ORDER["POLISHING"]) {
        newReworkCount = stone.reworkCount + 1;
        regressedFrom = stone.currentStage;

        await this.db.transaction(async (tx) => {
          await tx
            .update(stageEvents)
            .set({ completedAt: new Date() })
            .where(
              and(
                eq(stageEvents.stoneId, stone.id),
                eq(stageEvents.stage, stone.currentStage),
                isNull(stageEvents.completedAt),
              ),
            );

          await tx
            .update(stones)
            .set({ currentStage: "POLISHING", reworkCount: newReworkCount })
            .where(eq(stones.id, stone.id));

          await tx.insert(stageEvents).values({
            stoneId: stone.id,
            stage: "POLISHING",
            weightBefore: stone.currentWeightCt,
            notes: `Rework #${newReworkCount} — sent back from ${stone.currentStage} after QC failure (score ${result.overallScore})`,
          });
        });

        await this.trace.record({
          stoneId: stone.id,
          eventType: "REWORK_REGRESSED",
          actor: inspector.name,
          metadata: {
            fromStage: stone.currentStage,
            toStage: "POLISHING",
            reworkCount: newReworkCount,
            score: result.overallScore,
            defects: result.defects,
          },
        });

        this.events.emit({
          type: "stone:rework",
          stoneId: stone.id,
          qrCode: stone.qrCode,
          fromStage: stone.currentStage,
          reworkCount: newReworkCount,
          score: result.overallScore,
          actor: inspector.name,
        });
      }
    }

    return {
      id: qc.id,
      defects: result.defects,
      defectCount: result.defectCount,
      overallScore: result.overallScore,
      recommendation: result.recommendation,
      reasoning: result.reasoning,
      source: result.source,
      regressedFrom,
      reworkCount: newReworkCount,
    };
  }
}
