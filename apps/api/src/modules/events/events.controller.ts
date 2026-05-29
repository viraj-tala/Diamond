import { Controller, Sse } from "@nestjs/common";
import { map, type Observable } from "rxjs";
import type { LiveEvent } from "@diamond/shared";
import { EventsService } from "./events.service";

interface SseMessage {
  data: LiveEvent;
}

// NOTE: EventSource can't send an Authorization header, so this stream is
// currently unauthenticated. It only carries non-sensitive manufacturing
// activity. Token-over-SSE (query param / cookie) is a follow-up when the
// dashboard live feed is wired up.
@Controller("events")
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Sse()
  stream(): Observable<SseMessage> {
    return this.events.stream().pipe(map((event) => ({ data: event })));
  }
}
