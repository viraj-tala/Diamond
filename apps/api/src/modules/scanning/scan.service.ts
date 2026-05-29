import { Inject, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { eq, or } from "drizzle-orm";
import { devices, scanEvents, stones, type Database, type Device } from "@diamond/db";
import type { AuthUser, ScanInput, ScanResponse, Stage } from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import { StonesService } from "../manufacturing/stones.service";

export interface ScanContext {
  device?: Device;
  user?: AuthUser;
}

@Injectable()
export class ScanService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly stonesService: StonesService,
  ) {}

  async scan(input: ScanInput, ctx: ScanContext): Promise<ScanResponse> {
    let userId: string | null = null;
    let actor: string;
    let location: string | undefined;

    if (ctx.device) {
      actor = `device:${ctx.device.name}`;
      location = ctx.device.location ?? undefined;
    } else if (ctx.user) {
      userId = ctx.user.id;
      actor = ctx.user.name ?? "unknown";
    } else {
      throw new UnauthorizedException("Unauthorized");
    }

    const [stone] = await this.db
      .select()
      .from(stones)
      .where(or(eq(stones.qrCode, input.code), eq(stones.rfidTag, input.code)))
      .limit(1);
    if (!stone) throw new NotFoundException("Stone not found for code");

    // Idempotency: devices retry on flaky Wi-Fi; the clientEventId lets the
    // server recognize a duplicate and return the prior result instead of
    // advancing the stone twice.
    let idempotencyKey: string | null = null;
    if (ctx.device && input.clientEventId) {
      idempotencyKey = `device:${ctx.device.id}:${input.clientEventId}`;
      const [existing] = await this.db
        .select()
        .from(scanEvents)
        .where(eq(scanEvents.idempotencyKey, idempotencyKey))
        .limit(1);
      if (existing) {
        return {
          ok: true,
          idempotent: true,
          from: existing.fromStage as Stage,
          to: existing.toStage as Stage,
        };
      }
    }

    const result = await this.stonesService.advance({
      stoneId: stone.id,
      weightAfter: input.weightAfter,
      workerId: input.workerId,
      notes: input.notes,
      actor,
      location,
    });

    await this.db.insert(scanEvents).values({
      stoneId: stone.id,
      deviceId: ctx.device?.id ?? null,
      userId,
      scanCode: input.code,
      fromStage: result.from,
      toStage: result.to,
      weightAfter: result.weightAfter,
      idempotencyKey,
    });

    if (ctx.device) {
      await this.db
        .update(devices)
        .set({ lastSeenAt: new Date() })
        .where(eq(devices.id, ctx.device.id));
    }

    return {
      ok: true,
      stoneId: stone.id,
      qrCode: stone.qrCode,
      from: result.from,
      to: result.to,
      weightAfter: result.weightAfter,
      lossCt: result.lossCt,
    };
  }
}
