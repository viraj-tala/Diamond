import { Injectable } from "@nestjs/common";
import { Subject, type Observable } from "rxjs";
import type { LiveEvent } from "@diamond/shared";

// Distributive Omit so each branch of LiveEvent keeps its own discriminator
// while making `ts` optional on the emit input.
type EmitInput = LiveEvent extends infer E
  ? E extends { ts: string }
    ? Omit<E, "ts"> & { ts?: string }
    : never
  : never;

/**
 * In-process pub/sub for live domain events, streamed to clients over SSE.
 * Single-instance today; swap the Subject for Redis pub/sub when scaling out.
 */
@Injectable()
export class EventsService {
  private readonly events$ = new Subject<LiveEvent>();

  emit(event: EmitInput): void {
    const full = { ...event, ts: event.ts ?? new Date().toISOString() } as LiveEvent;
    this.events$.next(full);
  }

  stream(): Observable<LiveEvent> {
    return this.events$.asObservable();
  }
}
