import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, count, desc, eq, ilike, isNull, type SQL } from "drizzle-orm";
import { qualityChecks, stageEvents, stones, type Database } from "@diamond/db";
import {
  STAGES,
  STAGE_ORDER,
  type CreateStoneInput,
  type CreateStoneResponse,
  type ListStonesQuery,
  type Stage,
  type StoneDetail,
  type StoneListItem,
  type StoneListResponse,
} from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import { TraceService } from "../traceability/trace.service";
import { EventsService } from "../events/events.service";

export interface AdvanceInput {
  stoneId: string;
  weightAfter?: number;
  workerId?: string | null;
  notes?: string;
  actor: string;
  location?: string;
}

export interface AdvanceResult {
  stoneId: string;
  from: Stage;
  to: Stage;
  weightAfter: number;
  lossCt: number;
}

@Injectable()
export class StonesService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly trace: TraceService,
    private readonly events: EventsService,
  ) {}

  async list(query: ListStonesQuery): Promise<StoneListResponse> {
    const conditions: SQL[] = [];
    if (query.stage) conditions.push(eq(stones.currentStage, query.stage));
    if (query.q) conditions.push(ilike(stones.qrCode, `%${query.q}%`));
    const where = conditions.length ? and(...conditions) : undefined;

    const [rows, byStage] = await Promise.all([
      this.db.query.stones.findMany({
        where,
        orderBy: [desc(stones.updatedAt)],
        limit: 200,
        with: { roughStone: { columns: { code: true } } },
      }),
      this.db
        .select({ stage: stones.currentStage, c: count() })
        .from(stones)
        .groupBy(stones.currentStage),
    ]);

    const counts = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>;
    for (const row of byStage) counts[row.stage as Stage] = Number(row.c);

    return {
      items: rows.map((s) => this.toListItem(s, s.roughStone?.code ?? null)),
      counts,
    };
  }

  async detail(id: string): Promise<StoneDetail> {
    const stone = await this.db.query.stones.findFirst({
      where: eq(stones.id, id),
      with: {
        roughStone: { columns: { code: true } },
        events: { orderBy: [asc(stageEvents.startedAt)] },
      },
    });
    if (!stone) throw new NotFoundException("Stone not found");

    return {
      ...this.toListItem(stone, stone.roughStone?.code ?? null),
      createdAt: stone.createdAt.toISOString(),
      events: stone.events.map((e) => ({
        id: e.id,
        stage: e.stage as Stage,
        startedAt: e.startedAt.toISOString(),
        completedAt: e.completedAt ? e.completedAt.toISOString() : null,
        weightBefore: e.weightBefore,
        weightAfter: e.weightAfter ?? null,
        lossCt: e.lossCt ?? null,
        workerId: e.workerId ?? null,
        notes: e.notes ?? null,
      })),
    };
  }

  async create(dto: CreateStoneInput, actor: string): Promise<CreateStoneResponse> {
    try {
      const stone = await this.db.transaction(async (tx) => {
        const [created] = await tx
          .insert(stones)
          .values({
            qrCode: dto.qrCode,
            rfidTag: dto.rfidTag || null,
            roughStoneId: dto.roughStoneId || null,
            startWeightCt: dto.startWeightCt,
            currentWeightCt: dto.startWeightCt,
            currentStage: "PLANNING",
            notes: dto.notes,
          })
          .returning();

        await tx.insert(stageEvents).values({
          stoneId: created.id,
          stage: "PLANNING",
          weightBefore: dto.startWeightCt,
        });

        return created;
      });

      await this.trace.record({
        stoneId: stone.id,
        eventType: "RECEIVED",
        actor,
        metadata: { startWeightCt: dto.startWeightCt, roughStoneId: dto.roughStoneId },
      });

      this.events.emit({
        type: "stone:created",
        stoneId: stone.id,
        qrCode: stone.qrCode,
        startWeightCt: dto.startWeightCt,
        actor,
      });

      return { id: stone.id };
    } catch (e: unknown) {
      const err = e as { code?: string; constraint_name?: string };
      if (err.code === "23505") {
        if (err.constraint_name?.includes("rfid")) {
          throw new ConflictException("That RFID tag is already assigned to another stone.");
        }
        if (err.constraint_name?.includes("rough")) {
          throw new ConflictException("That rough is already linked to a different stone.");
        }
        throw new ConflictException("That QR / barcode is already in use. Try another.");
      }
      throw e;
    }
  }

  /**
   * Advance a stone to the next manufacturing stage. Enforces the QC gate
   * (must PASS before CERTIFICATION), records weight loss, writes a trace
   * event, and emits a live event. Reused by the scanning module.
   */
  async advance(input: AdvanceInput): Promise<AdvanceResult> {
    const [stone] = await this.db
      .select()
      .from(stones)
      .where(eq(stones.id, input.stoneId))
      .limit(1);
    if (!stone) throw new NotFoundException("Stone not found");

    const from = stone.currentStage as Stage;
    const currentIdx = STAGE_ORDER[from] ?? 0;
    const to = STAGES[currentIdx + 1];
    if (!to) throw new BadRequestException("Stone already completed");

    if (from === "QC") {
      const [latestQc] = await this.db
        .select({ recommendation: qualityChecks.recommendation })
        .from(qualityChecks)
        .where(eq(qualityChecks.stoneId, stone.id))
        .orderBy(desc(qualityChecks.createdAt))
        .limit(1);
      if (!latestQc) {
        throw new BadRequestException(
          "Run a quality inspection before advancing to CERTIFICATION.",
        );
      }
      if (latestQc.recommendation !== "PASS") {
        throw new BadRequestException(
          `Latest QC result is ${latestQc.recommendation}. Stone must PASS quality control before advancing to CERTIFICATION.`,
        );
      }
    }

    // weightAfter is optional — scan-only advances (IoT gates without a scale)
    // default to the current weight, recording zero loss for that stage.
    const weightAfter = input.weightAfter ?? stone.currentWeightCt;
    if (weightAfter <= 0) throw new BadRequestException("Weight after must be positive");
    if (weightAfter > stone.currentWeightCt) {
      throw new BadRequestException("Weight after cannot exceed current weight");
    }
    const lossCt = stone.currentWeightCt - weightAfter;

    await this.db.transaction(async (tx) => {
      const [currentEvent] = await tx
        .select({ id: stageEvents.id })
        .from(stageEvents)
        .where(
          and(
            eq(stageEvents.stoneId, stone.id),
            eq(stageEvents.stage, stone.currentStage),
            isNull(stageEvents.completedAt),
          ),
        )
        .orderBy(desc(stageEvents.startedAt))
        .limit(1);

      if (currentEvent) {
        await tx
          .update(stageEvents)
          .set({
            completedAt: new Date(),
            weightAfter,
            lossCt,
            workerId: input.workerId || null,
            notes: input.notes,
          })
          .where(eq(stageEvents.id, currentEvent.id));
      }

      await tx
        .update(stones)
        .set({ currentStage: to, currentWeightCt: weightAfter })
        .where(eq(stones.id, stone.id));

      if (to !== "COMPLETED") {
        await tx.insert(stageEvents).values({
          stoneId: stone.id,
          stage: to,
          weightBefore: weightAfter,
        });
      }
    });

    await this.trace.record({
      stoneId: stone.id,
      eventType: to === "COMPLETED" ? "COMPLETED" : `STAGE_${to}`,
      actor: input.actor,
      location: input.location,
      metadata: { from, to, weightAfter, lossCt },
    });

    this.events.emit({
      type: "stone:advanced",
      stoneId: stone.id,
      qrCode: stone.qrCode,
      from,
      to,
      weightAfter,
      lossCt,
      actor: input.actor,
    });

    return { stoneId: stone.id, from, to, weightAfter, lossCt };
  }

  private toListItem(
    s: {
      id: string;
      qrCode: string;
      rfidTag: string | null;
      currentStage: string;
      startWeightCt: number;
      currentWeightCt: number;
      reworkCount: number;
      notes: string | null;
      updatedAt: Date;
    },
    roughCode: string | null,
  ): StoneListItem {
    return {
      id: s.id,
      qrCode: s.qrCode,
      rfidTag: s.rfidTag,
      currentStage: s.currentStage as Stage,
      startWeightCt: s.startWeightCt,
      currentWeightCt: s.currentWeightCt,
      reworkCount: s.reworkCount,
      notes: s.notes,
      updatedAt: s.updatedAt.toISOString(),
      roughCode,
    };
  }
}
