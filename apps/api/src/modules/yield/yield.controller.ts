import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import {
  createRoughSchema,
  selectPlanSchema,
  type AuthUser,
  type CreateRoughInput,
  type CreateRoughResponse,
  type RoughDetail,
  type RoughListResponse,
  type SelectPlanInput,
} from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { YieldService } from "./yield.service";

@Controller("yield/rough")
@UseGuards(JwtAuthGuard)
export class YieldController {
  constructor(private readonly yieldService: YieldService) {}

  @Get()
  list(): Promise<RoughListResponse> {
    return this.yieldService.list();
  }

  @Get(":id")
  detail(@Param("id") id: string): Promise<RoughDetail> {
    return this.yieldService.detail(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createRoughSchema)) body: CreateRoughInput,
    @CurrentUser() user: AuthUser,
  ): Promise<CreateRoughResponse> {
    return this.yieldService.create(body, user.id);
  }

  @Post(":id/select")
  selectPlan(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(selectPlanSchema)) body: SelectPlanInput,
  ) {
    return this.yieldService.selectPlan(id, body.planId);
  }
}
