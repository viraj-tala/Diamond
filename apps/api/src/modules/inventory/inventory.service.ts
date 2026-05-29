import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, gte, isNull, lte, type SQL } from "drizzle-orm";
import {
  inquiries,
  inventoryItems,
  marketplaceListings,
  stones,
  type Database,
} from "@diamond/db";
import {
  type AuthUser,
  type CreateInventoryItemInput,
  type CreateInventoryResponse,
  type CreateListingInput,
  type InventoryCandidatesResponse,
  type InventoryDetail,
  type InventoryListResponse,
  type InventoryQuery,
  type InventoryStatus,
  type UpdateInventoryStatusInput,
} from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import { TraceService } from "../traceability/trace.service";
import { EventsService } from "../events/events.service";

@Injectable()
export class InventoryService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly trace: TraceService,
    private readonly events: EventsService,
  ) {}

  async list(query: InventoryQuery): Promise<InventoryListResponse> {
    const conditions: SQL[] = [];
    if (query.shape) conditions.push(eq(inventoryItems.shape, query.shape));
    if (query.color) conditions.push(eq(inventoryItems.color, query.color));
    if (query.clarity) conditions.push(eq(inventoryItems.clarity, query.clarity));
    if (query.status) conditions.push(eq(inventoryItems.status, query.status));
    if (query.caratMin !== undefined) {
      conditions.push(gte(inventoryItems.caratWeight, query.caratMin));
    }
    if (query.caratMax !== undefined) {
      conditions.push(lte(inventoryItems.caratWeight, query.caratMax));
    }
    const where = conditions.length ? and(...conditions) : undefined;

    const items = await this.db.query.inventoryItems.findMany({
      where,
      orderBy: [desc(inventoryItems.createdAt)],
      limit: 200,
      with: { listing: { columns: { id: true } } },
    });

    return {
      items: items.map((i) => ({
        id: i.id,
        sku: i.sku,
        shape: i.shape,
        caratWeight: i.caratWeight,
        color: i.color,
        clarity: i.clarity,
        certBody: i.certBody,
        certificateNo: i.certificateNo,
        pricePerCt: i.pricePerCt,
        totalPrice: i.totalPrice,
        status: i.status as InventoryStatus,
        listed: Boolean(i.listing),
      })),
    };
  }

  async candidates(): Promise<InventoryCandidatesResponse> {
    // COMPLETED stones not yet linked to an inventory item.
    const rows = await this.db
      .select({
        id: stones.id,
        qrCode: stones.qrCode,
        currentWeightCt: stones.currentWeightCt,
      })
      .from(stones)
      .leftJoin(inventoryItems, eq(inventoryItems.stoneId, stones.id))
      .where(and(eq(stones.currentStage, "COMPLETED"), isNull(inventoryItems.id)))
      .orderBy(desc(stones.updatedAt))
      .limit(200);
    return { items: rows };
  }

  async detail(id: string): Promise<InventoryDetail> {
    const item = await this.db.query.inventoryItems.findFirst({
      where: eq(inventoryItems.id, id),
      with: {
        listing: { with: { inquiries: { orderBy: [desc(inquiries.createdAt)] } } },
        stone: { columns: { qrCode: true } },
      },
    });
    if (!item) throw new NotFoundException("Inventory item not found");

    return {
      id: item.id,
      sku: item.sku,
      shape: item.shape,
      caratWeight: item.caratWeight,
      color: item.color,
      clarity: item.clarity,
      cut: item.cut,
      polish: item.polish,
      symmetry: item.symmetry,
      fluorescence: item.fluorescence,
      certBody: item.certBody,
      certificateNo: item.certificateNo,
      imageUrl: item.imageUrl,
      videoUrl: item.videoUrl,
      pricePerCt: item.pricePerCt,
      totalPrice: item.totalPrice,
      status: item.status as InventoryStatus,
      location: item.location,
      createdAt: item.createdAt.toISOString(),
      stoneQrCode: item.stone?.qrCode ?? null,
      listing: item.listing
        ? {
            listPrice: item.listing.listPrice,
            isPublic: item.listing.isPublic,
            description: item.listing.description,
            inquiries: item.listing.inquiries.map((inq) => ({
              id: inq.id,
              buyerName: inq.buyerName,
              buyerEmail: inq.buyerEmail,
              buyerPhone: inq.buyerPhone,
              message: inq.message,
              createdAt: inq.createdAt.toISOString(),
            })),
          }
        : null,
    };
  }

  async create(dto: CreateInventoryItemInput): Promise<CreateInventoryResponse> {
    const totalPrice = dto.caratWeight * dto.pricePerCt;
    try {
      const [item] = await this.db
        .insert(inventoryItems)
        .values({
          sku: dto.sku,
          shape: dto.shape,
          caratWeight: dto.caratWeight,
          color: dto.color,
          clarity: dto.clarity,
          pricePerCt: dto.pricePerCt,
          totalPrice,
          certBody: dto.certBody,
          certificateNo: dto.certificateNo,
          imageUrl: dto.imageUrl,
          videoUrl: dto.videoUrl,
          location: dto.location,
          stoneId: dto.stoneId,
        })
        .returning({ id: inventoryItems.id });
      return { id: item.id };
    } catch (e: unknown) {
      if ((e as { code?: string }).code === "23505") {
        throw new ConflictException("SKU already exists");
      }
      throw e;
    }
  }

  async updateStatus(
    id: string,
    dto: UpdateInventoryStatusInput,
    actor: AuthUser,
  ): Promise<{ ok: true }> {
    const [item] = await this.db
      .update(inventoryItems)
      .set({ status: dto.status })
      .where(eq(inventoryItems.id, id))
      .returning();
    if (!item) throw new NotFoundException("Inventory item not found");

    if (dto.status === "SOLD") {
      if (item.stoneId) {
        await this.trace.record({
          stoneId: item.stoneId,
          eventType: "SOLD",
          actor: actor.name,
          metadata: { sku: item.sku, totalPrice: item.totalPrice },
        });
      }
      this.events.emit({
        type: "inventory:sold",
        itemId: item.id,
        sku: item.sku,
        totalPrice: item.totalPrice,
        caratWeight: item.caratWeight,
      });
    }

    return { ok: true };
  }

  async upsertListing(
    id: string,
    dto: CreateListingInput,
    seller: AuthUser,
  ): Promise<{ ok: true }> {
    await this.db.transaction(async (tx) => {
      await tx
        .insert(marketplaceListings)
        .values({
          itemId: id,
          sellerId: seller.id,
          listPrice: dto.listPrice,
          description: dto.description,
          isPublic: true,
        })
        .onConflictDoUpdate({
          target: marketplaceListings.itemId,
          set: { listPrice: dto.listPrice, description: dto.description, isPublic: true },
        });

      await tx
        .update(inventoryItems)
        .set({ status: "LISTED" })
        .where(eq(inventoryItems.id, id));
    });
    return { ok: true };
  }

  async removeListing(id: string): Promise<{ ok: true }> {
    await this.db.transaction(async (tx) => {
      await tx.delete(marketplaceListings).where(eq(marketplaceListings.itemId, id));
      await tx
        .update(inventoryItems)
        .set({ status: "IN_STOCK" })
        .where(eq(inventoryItems.id, id));
    });
    return { ok: true };
  }
}
