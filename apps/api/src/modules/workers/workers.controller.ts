import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import {
  createWorkerSchema,
  incentiveSchema,
  workerLogSchema,
  type CreateWorkerInput,
  type CreateWorkerResponse,
  type IncentiveInput,
  type WorkerDetail,
  type WorkerListResponse,
  type WorkerLogInput,
} from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { WorkersService } from "./workers.service";

@Controller("workers")
@UseGuards(JwtAuthGuard)
export class WorkersController {
  constructor(private readonly workers: WorkersService) {}

  @Get()
  list(): Promise<WorkerListResponse> {
    return this.workers.list();
  }

  @Get(":id")
  detail(@Param("id") id: string): Promise<WorkerDetail> {
    return this.workers.detail(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createWorkerSchema)) body: CreateWorkerInput,
  ): Promise<CreateWorkerResponse> {
    return this.workers.create(body);
  }

  @Post(":id/log")
  addLog(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(workerLogSchema)) body: WorkerLogInput,
  ) {
    return this.workers.addLog(id, body);
  }

  @Post(":id/incentive")
  addIncentive(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(incentiveSchema)) body: IncentiveInput,
  ) {
    return this.workers.addIncentive(id, body);
  }
}
