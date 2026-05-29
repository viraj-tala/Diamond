import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { asc, count, desc, eq, inArray, ne, sum } from "drizzle-orm";
import {
  jobOrderItems,
  jobOrders,
  stones,
  vendors,
  type Database,
} from "@diamond/db";
import {
  type AuthUser,
  type CreateJobOrderInput,
  type CreateJobOrderResponse,
  type CreateVendorInput,
  type CreateVendorResponse,
  type JobCandidatesResponse,
  type JobOrderDetail,
  type JobOrderListResponse,
  type JobStatus,
  type JobType,
  type MarkPaidInput,
  type ReturnOrderInput,
  type VendorsResponse,
} from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import { TraceService } from "../traceability/trace.service";

@Injectable()
export class JobWorkService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly trace: TraceService,
  ) {}

  async list(): Promise<JobOrderListResponse> {
    const [orders, [totals]] = await Promise.all([
      this.db.query.jobOrders.findMany({
        orderBy: [desc(jobOrders.sentAt)],
        with: { vendor: { columns: { name: true } }, items: { columns: { id: true } } },
      }),
      this.db
        .select({ lossCt: sum(jobOrders.lossCt), totalPayment: sum(jobOrders.totalPayment) })
        .from(jobOrders),
    ]);

    return {
      items: orders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        vendorName: o.vendor.name,
        jobType: o.jobType as JobType,
        itemCount: o.items.length,
        totalSentCt: o.totalSentCt,
        totalReturnCt: o.totalReturnCt,
        lossCt: o.lossCt,
        totalPayment: o.totalPayment,
        paid: o.paid,
        status: o.status as JobStatus,
      })),
      totals: {
        activeOrders: orders.filter((o) => o.status !== "CLOSED").length,
        totalLoss: Number(totals?.lossCt ?? 0),
        totalPayments: Number(totals?.totalPayment ?? 0),
      },
    };
  }

  async detail(id: string): Promise<JobOrderDetail> {
    const order = await this.db.query.jobOrders.findFirst({
      where: eq(jobOrders.id, id),
      with: {
        vendor: { columns: { name: true } },
        items: { with: { stone: { columns: { qrCode: true } } } },
      },
    });
    if (!order) throw new NotFoundException("Job order not found");

    return {
      id: order.id,
      orderCode: order.orderCode,
      vendorName: order.vendor.name,
      jobType: order.jobType as JobType,
      status: order.status as JobStatus,
      sentAt: order.sentAt.toISOString(),
      returnedAt: order.returnedAt ? order.returnedAt.toISOString() : null,
      totalSentCt: order.totalSentCt,
      totalReturnCt: order.totalReturnCt,
      lossCt: order.lossCt,
      ratePerCt: order.ratePerCt,
      totalPayment: order.totalPayment,
      paid: order.paid,
      items: order.items.map((it) => ({
        id: it.id,
        stoneId: it.stoneId,
        qrCode: it.stone.qrCode,
        sentWeightCt: it.sentWeightCt,
        returnWeightCt: it.returnWeightCt ?? null,
      })),
    };
  }

  async candidates(): Promise<JobCandidatesResponse> {
    const rows = await this.db
      .select({
        id: stones.id,
        qrCode: stones.qrCode,
        currentStage: stones.currentStage,
        currentWeightCt: stones.currentWeightCt,
      })
      .from(stones)
      .where(ne(stones.currentStage, "COMPLETED"))
      .orderBy(desc(stones.updatedAt))
      .limit(300);
    return { items: rows };
  }

  async listVendors(): Promise<VendorsResponse> {
    const rows = await this.db
      .select({
        id: vendors.id,
        name: vendors.name,
        contact: vendors.contact,
        phone: vendors.phone,
        createdAt: vendors.createdAt,
        orderCount: count(jobOrders.id),
      })
      .from(vendors)
      .leftJoin(jobOrders, eq(jobOrders.vendorId, vendors.id))
      .groupBy(vendors.id)
      .orderBy(asc(vendors.name));

    return {
      items: rows.map((v) => ({
        id: v.id,
        name: v.name,
        contact: v.contact,
        phone: v.phone,
        createdAt: v.createdAt.toISOString(),
        orderCount: Number(v.orderCount),
      })),
    };
  }

  async createVendor(dto: CreateVendorInput): Promise<CreateVendorResponse> {
    try {
      const [v] = await this.db.insert(vendors).values(dto).returning({ id: vendors.id });
      return { id: v.id };
    } catch (e: unknown) {
      if ((e as { code?: string }).code === "23505") {
        throw new ConflictException("Vendor name must be unique");
      }
      throw e;
    }
  }

  async create(dto: CreateJobOrderInput, actor: AuthUser): Promise<CreateJobOrderResponse> {
    const sentStones = await this.db
      .select({ id: stones.id, currentWeightCt: stones.currentWeightCt, qrCode: stones.qrCode })
      .from(stones)
      .where(inArray(stones.id, dto.stoneIds));
    if (sentStones.length === 0) throw new BadRequestException("No stones found");

    const totalSent = sentStones.reduce((a, s) => a + s.currentWeightCt, 0);

    const [vendor] = await this.db
      .select({ name: vendors.name })
      .from(vendors)
      .where(eq(vendors.id, dto.vendorId))
      .limit(1);
    if (!vendor) throw new BadRequestException("Vendor not found");

    try {
      const order = await this.db.transaction(async (tx) => {
        const [created] = await tx
          .insert(jobOrders)
          .values({
            orderCode: dto.orderCode,
            vendorId: dto.vendorId,
            jobType: dto.jobType,
            ratePerCt: dto.ratePerCt,
            totalSentCt: totalSent,
            totalPayment: 0,
            status: "SENT",
          })
          .returning();

        await tx.insert(jobOrderItems).values(
          sentStones.map((s) => ({
            orderId: created.id,
            stoneId: s.id,
            sentWeightCt: s.currentWeightCt,
          })),
        );

        return created;
      });

      await Promise.all(
        sentStones.map((s) =>
          this.trace.record({
            stoneId: s.id,
            eventType: "SENT_TO_VENDOR",
            actor: actor.name,
            location: vendor.name,
            metadata: { orderCode: dto.orderCode, weight: s.currentWeightCt },
          }),
        ),
      );

      return { id: order.id };
    } catch (e: unknown) {
      if ((e as { code?: string }).code === "23505") {
        throw new ConflictException("That order code is already in use. Try another.");
      }
      throw e;
    }
  }

  async processReturn(id: string, dto: ReturnOrderInput, actor: AuthUser): Promise<{ ok: true }> {
    const [order] = await this.db
      .select({
        id: jobOrders.id,
        orderCode: jobOrders.orderCode,
        totalSentCt: jobOrders.totalSentCt,
        ratePerCt: jobOrders.ratePerCt,
        vendorName: vendors.name,
      })
      .from(jobOrders)
      .innerJoin(vendors, eq(jobOrders.vendorId, vendors.id))
      .where(eq(jobOrders.id, id))
      .limit(1);
    if (!order) throw new NotFoundException("Job order not found");

    const totalReturn = dto.items.reduce((a, it) => a + it.returnWeightCt, 0);
    const loss = order.totalSentCt - totalReturn;
    const payment = order.ratePerCt * totalReturn;

    await this.db.transaction(async (tx) => {
      for (const it of dto.items) {
        await tx
          .update(jobOrderItems)
          .set({ returnWeightCt: it.returnWeightCt })
          .where(eq(jobOrderItems.id, it.id));
        await tx
          .update(stones)
          .set({ currentWeightCt: it.returnWeightCt })
          .where(eq(stones.id, it.stoneId));
      }
      await tx
        .update(jobOrders)
        .set({
          totalReturnCt: totalReturn,
          lossCt: loss,
          returnedAt: new Date(),
          status: "RETURNED",
          totalPayment: payment,
        })
        .where(eq(jobOrders.id, id));
    });

    await Promise.all(
      dto.items.map((it) =>
        this.trace.record({
          stoneId: it.stoneId,
          eventType: "RETURNED_FROM_VENDOR",
          actor: actor.name,
          location: order.vendorName,
          metadata: { orderCode: order.orderCode, returnWeight: it.returnWeightCt },
        }),
      ),
    );

    return { ok: true };
  }

  async setPaid(id: string, dto: MarkPaidInput): Promise<{ ok: true }> {
    await this.db
      .update(jobOrders)
      .set({ paid: dto.paid, status: dto.paid ? "CLOSED" : "RETURNED" })
      .where(eq(jobOrders.id, id));
    return { ok: true };
  }
}
