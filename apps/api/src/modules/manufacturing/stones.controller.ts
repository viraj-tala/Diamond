import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import {
  advanceStoneSchema,
  createStoneSchema,
  listStonesQuerySchema,
  type AdvanceStoneInput,
  type AdvanceStoneResponse,
  type AuthUser,
  type CreateStoneInput,
  type CreateStoneResponse,
  type ListStonesQuery,
  type StoneDetail,
  type StoneListResponse,
} from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { StonesService } from "./stones.service";

@Controller("stones")
@UseGuards(JwtAuthGuard)
export class StonesController {
  constructor(private readonly stones: StonesService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(listStonesQuerySchema)) query: ListStonesQuery,
  ): Promise<StoneListResponse> {
    return this.stones.list(query);
  }

  @Get(":id")
  detail(@Param("id") id: string): Promise<StoneDetail> {
    return this.stones.detail(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createStoneSchema)) body: CreateStoneInput,
    @CurrentUser() user: AuthUser,
  ): Promise<CreateStoneResponse> {
    return this.stones.create(body, user.name);
  }

  @Post(":id/advance")
  async advance(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(advanceStoneSchema)) body: AdvanceStoneInput,
    @CurrentUser() user: AuthUser,
  ): Promise<AdvanceStoneResponse> {
    const result = await this.stones.advance({
      stoneId: id,
      weightAfter: body.weightAfter,
      workerId: body.workerId,
      notes: body.notes,
      actor: user.name,
    });
    return { ok: true, ...result };
  }
}
