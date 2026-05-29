import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import type { TraceChainResponse, TraceListResponse } from "@diamond/shared";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TraceService } from "./trace.service";

@Controller("traceability")
@UseGuards(JwtAuthGuard)
export class TraceabilityController {
  constructor(private readonly trace: TraceService) {}

  @Get()
  list(): Promise<TraceListResponse> {
    return this.trace.listRecent();
  }

  @Get(":stoneId")
  chain(@Param("stoneId") stoneId: string): Promise<TraceChainResponse> {
    return this.trace.chain(stoneId);
  }
}
