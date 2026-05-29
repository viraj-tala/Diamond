import { Controller, Get, UseGuards } from "@nestjs/common";
import type { DashboardResponse } from "@diamond/shared";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { DashboardService } from "./dashboard.service";

@Controller("dashboard")
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get("stats")
  stats(): Promise<DashboardResponse> {
    return this.dashboard.stats();
  }
}
