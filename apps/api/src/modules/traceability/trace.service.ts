import { Inject, Injectable } from "@nestjs/common";
import { desc, eq } from "drizzle-orm";
import { traceEvents, type Database } from "@diamond/db";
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
}
