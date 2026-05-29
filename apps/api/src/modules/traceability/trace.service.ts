import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { asc, count, desc, eq } from "drizzle-orm";
import { stones, traceEvents, type Database } from "@diamond/db";
import type { TraceChainResponse, TraceListResponse } from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import { hashTraceEvent } from "./trace-hash";

interface RecordInput {
  stoneId: string;
  eventType: string;
  actor: string;
  location?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Append a tamper-evident trace event. Each event hashes the previous event's
 * hash, forming a per-stone chain that can later be verified end to end.
 */
@Injectable()
export class TraceService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async record({ stoneId, eventType, actor, location, metadata }: RecordInput) {
    const [prev] = await this.db
      .select({ hash: traceEvents.hash })
      .from(traceEvents)
      .where(eq(traceEvents.stoneId, stoneId))
      .orderBy(desc(traceEvents.recordedAt))
      .limit(1);

    const recordedAt = new Date();
    const metaStr = metadata ? JSON.stringify(metadata) : null;
    const hash = hashTraceEvent({
      stoneId,
      eventType,
      actor,
      location: location ?? null,
      metadata: metaStr,
      recordedAt,
      prevHash: prev?.hash ?? null,
    });

    const [inserted] = await this.db
      .insert(traceEvents)
      .values({
        stoneId,
        eventType,
        actor,
        location: location ?? null,
        metadata: metaStr,
        recordedAt,
        prevHash: prev?.hash ?? null,
        hash,
      })
      .returning();

    return inserted;
  }

  async listRecent(): Promise<TraceListResponse> {
    const [recent, [stoneCountRow], [eventCountRow]] = await Promise.all([
      this.db.query.traceEvents.findMany({
        orderBy: [desc(traceEvents.recordedAt)],
        limit: 60,
        with: { stone: { columns: { id: true, qrCode: true } } },
      }),
      this.db.select({ c: count() }).from(stones),
      this.db.select({ c: count() }).from(traceEvents),
    ]);

    return {
      items: recent.map((e) => ({
        id: e.id,
        stoneId: e.stoneId,
        qrCode: e.stone.qrCode,
        eventType: e.eventType,
        actor: e.actor,
        hash: e.hash,
        recordedAt: e.recordedAt.toISOString(),
      })),
      stoneCount: Number(stoneCountRow.c),
      eventCount: Number(eventCountRow.c),
    };
  }

  async chain(stoneId: string): Promise<TraceChainResponse> {
    const stone = await this.db.query.stones.findFirst({
      where: eq(stones.id, stoneId),
      with: {
        roughStone: { columns: { code: true } },
        traceEvents: { orderBy: [asc(traceEvents.recordedAt)] },
      },
    });
    if (!stone) throw new NotFoundException("Stone not found");

    let prevHash: string | null = null;
    let allValid = true;
    const events = stone.traceEvents.map((ev) => {
      const expected = hashTraceEvent({
        stoneId: ev.stoneId,
        eventType: ev.eventType,
        actor: ev.actor,
        location: ev.location,
        metadata: ev.metadata,
        recordedAt: ev.recordedAt,
        prevHash,
      });
      const valid = expected === ev.hash;
      if (!valid) allValid = false;
      prevHash = ev.hash;
      return {
        id: ev.id,
        eventType: ev.eventType,
        actor: ev.actor,
        location: ev.location,
        recordedAt: ev.recordedAt.toISOString(),
        prevHash: ev.prevHash,
        hash: ev.hash,
        metadata: ev.metadata,
        valid,
      };
    });

    return {
      stoneId: stone.id,
      qrCode: stone.qrCode,
      roughCode: stone.roughStone?.code ?? null,
      allValid,
      events,
    };
  }
}
