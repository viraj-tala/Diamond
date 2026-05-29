import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import {
  createJobOrderSchema,
  createVendorSchema,
  markPaidSchema,
  returnOrderSchema,
  type AuthUser,
  type CreateJobOrderInput,
  type CreateJobOrderResponse,
  type CreateVendorInput,
  type CreateVendorResponse,
  type JobCandidatesResponse,
  type JobOrderDetail,
  type JobOrderListResponse,
  type MarkPaidInput,
  type ReturnOrderInput,
  type VendorsResponse,
} from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { JobWorkService } from "./jobwork.service";

@Controller("jobwork")
@UseGuards(JwtAuthGuard)
export class JobWorkController {
  constructor(private readonly jobwork: JobWorkService) {}

  @Get()
  list(): Promise<JobOrderListResponse> {
    return this.jobwork.list();
  }

  // Specific routes before ":id".
  @Get("vendors")
  vendors(): Promise<VendorsResponse> {
    return this.jobwork.listVendors();
  }

  @Get("candidates")
  candidates(): Promise<JobCandidatesResponse> {
    return this.jobwork.candidates();
  }

  @Get(":id")
  detail(@Param("id") id: string): Promise<JobOrderDetail> {
    return this.jobwork.detail(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createJobOrderSchema)) body: CreateJobOrderInput,
    @CurrentUser() user: AuthUser,
  ): Promise<CreateJobOrderResponse> {
    return this.jobwork.create(body, user);
  }

  @Post("vendors")
  createVendor(
    @Body(new ZodValidationPipe(createVendorSchema)) body: CreateVendorInput,
  ): Promise<CreateVendorResponse> {
    return this.jobwork.createVendor(body);
  }

  @Post(":id/return")
  processReturn(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(returnOrderSchema)) body: ReturnOrderInput,
    @CurrentUser() user: AuthUser,
  ) {
    return this.jobwork.processReturn(id, body, user);
  }

  @Post(":id/pay")
  setPaid(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(markPaidSchema)) body: MarkPaidInput,
  ) {
    return this.jobwork.setPaid(id, body);
  }
}
