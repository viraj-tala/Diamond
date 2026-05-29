import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  createInventoryItemSchema,
  createListingSchema,
  inventoryQuerySchema,
  updateInventoryStatusSchema,
  type AuthUser,
  type CreateInventoryItemInput,
  type CreateInventoryResponse,
  type CreateListingInput,
  type InventoryCandidatesResponse,
  type InventoryDetail,
  type InventoryListResponse,
  type InventoryQuery,
  type UpdateInventoryStatusInput,
} from "@diamond/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { InventoryService } from "./inventory.service";

@Controller("inventory")
@UseGuards(JwtAuthGuard)
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(inventoryQuerySchema)) query: InventoryQuery,
  ): Promise<InventoryListResponse> {
    return this.inventory.list(query);
  }

  // Must be declared before ":id" so it isn't captured as an id.
  @Get("candidates")
  candidates(): Promise<InventoryCandidatesResponse> {
    return this.inventory.candidates();
  }

  @Get(":id")
  detail(@Param("id") id: string): Promise<InventoryDetail> {
    return this.inventory.detail(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createInventoryItemSchema)) body: CreateInventoryItemInput,
  ): Promise<CreateInventoryResponse> {
    return this.inventory.create(body);
  }

  @Post(":id/status")
  updateStatus(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateInventoryStatusSchema)) body: UpdateInventoryStatusInput,
    @CurrentUser() user: AuthUser,
  ) {
    return this.inventory.updateStatus(id, body, user);
  }

  @Post(":id/listing")
  upsertListing(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(createListingSchema)) body: CreateListingInput,
    @CurrentUser() user: AuthUser,
  ) {
    return this.inventory.upsertListing(id, body, user);
  }

  @Delete(":id/listing")
  removeListing(@Param("id") id: string) {
    return this.inventory.removeListing(id);
  }
}
