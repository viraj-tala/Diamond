import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import {
  createQualityCheckSchema,
  type AuthUser,
  type CreateQualityCheckInput,
  type InspectionResult,
  type QcCandidatesResponse,
  type QualityListResponse,
} from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { QualityService } from "./quality.service";

@Controller("quality")
@UseGuards(JwtAuthGuard)
export class QualityController {
  constructor(private readonly quality: QualityService) {}

  @Get()
  list(): Promise<QualityListResponse> {
    return this.quality.list();
  }

  @Get("candidates")
  candidates(): Promise<QcCandidatesResponse> {
    return this.quality.candidates();
  }

  @Post()
  inspect(
    @Body(new ZodValidationPipe(createQualityCheckSchema)) body: CreateQualityCheckInput,
    @CurrentUser() user: AuthUser,
  ): Promise<InspectionResult> {
    return this.quality.inspect(body, user);
  }
}
