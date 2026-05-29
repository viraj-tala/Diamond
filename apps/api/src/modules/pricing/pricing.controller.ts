import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import {
  createPricePointSchema,
  pricingQuerySchema,
  type CreatePricePointInput,
  type PricePointsResponse,
  type PricingQuery,
} from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PricingService } from "./pricing.service";

@Controller("pricing")
@UseGuards(JwtAuthGuard)
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  @Get()
  query(
    @Query(new ZodValidationPipe(pricingQuerySchema)) query: PricingQuery,
  ): Promise<PricePointsResponse> {
    return this.pricing.query(query);
  }

  @Post()
  create(@Body(new ZodValidationPipe(createPricePointSchema)) body: CreatePricePointInput) {
    return this.pricing.create(body);
  }
}
