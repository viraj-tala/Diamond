import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { desc, eq } from "drizzle-orm";
import { cutPlans, polishedOutputs, roughStones, type Database } from "@diamond/db";
import type {
  CreateRoughInput,
  CreateRoughResponse,
  CutPlanDto,
  RoughDetail,
  RoughListResponse,
} from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import { generatePlans } from "./plan-generator";

@Injectable()
export class YieldService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async list(): Promise<RoughListResponse> {
    const rows = await this.db.query.roughStones.findMany({
      orderBy: [desc(roughStones.createdAt)],
      with: { cutPlans: { orderBy: [desc(cutPlans.estProfit)], limit: 1 } },
    });

    return {
      items: rows.map((r) => {
        const best = r.cutPlans[0];
        return {
          id: r.id,
          code: r.code,
          weightCt: r.weightCt,
          color: r.color,
          clarity: r.clarity,
          shape: r.shape,
          costPerCt: r.costPerCt,
          createdAt: r.createdAt.toISOString(),
          bestPlanName: best?.name ?? null,
          bestPlanProfit: best?.estProfit ?? null,
        };
      }),
    };
  }

  async detail(id: string): Promise<RoughDetail> {
    const rough = await this.db.query.roughStones.findFirst({
      where: eq(roughStones.id, id),
      with: {
        cutPlans: {
          orderBy: [desc(cutPlans.estProfit)],
          with: { outputs: true, createdBy: { columns: { name: true } } },
        },
      },
    });
    if (!rough) throw new NotFoundException("Rough stone not found");

    const plans: CutPlanDto[] = rough.cutPlans.map((p) => ({
      id: p.id,
      name: p.name,
      strategy: p.strategy,
      expectedYieldPct: p.expectedYieldPct,
      estRevenue: p.estRevenue,
      estCost: p.estCost,
      estProfit: p.estProfit,
      notes: p.notes,
      isSelected: p.isSelected,
      createdByName: p.createdBy?.name ?? null,
      outputs: p.outputs.map((o) => ({
        id: o.id,
        weightCt: o.weightCt,
        shape: o.shape,
        color: o.color,
        clarity: o.clarity,
        estPricePerCt: o.estPricePerCt,
      })),
    }));

    return {
      id: rough.id,
      code: rough.code,
      weightCt: rough.weightCt,
      color: rough.color,
      clarity: rough.clarity,
      shape: rough.shape,
      costPerCt: rough.costPerCt,
      notes: rough.notes,
      createdAt: rough.createdAt.toISOString(),
      plans,
    };
  }

  async create(dto: CreateRoughInput, userId: string): Promise<CreateRoughResponse> {
    const plans = generatePlans(dto);
    try {
      const roughId = await this.db.transaction(async (tx) => {
        const [rough] = await tx
          .insert(roughStones)
          .values({
            code: dto.code,
            weightCt: dto.weightCt,
            color: dto.color,
            clarity: dto.clarity,
            shape: dto.shape,
            costPerCt: dto.costPerCt,
            notes: dto.notes,
          })
          .returning({ id: roughStones.id });

        for (const plan of plans) {
          const [createdPlan] = await tx
            .insert(cutPlans)
            .values({
              roughStoneId: rough.id,
              name: plan.name,
              strategy: plan.strategy,
              expectedYieldPct: plan.expectedYieldPct,
              estRevenue: plan.estRevenue,
              estCost: plan.estCost,
              estProfit: plan.estProfit,
              notes: plan.notes,
              createdById: userId,
            })
            .returning({ id: cutPlans.id });

          if (plan.outputs.length > 0) {
            await tx.insert(polishedOutputs).values(
              plan.outputs.map((o) => ({
                planId: createdPlan.id,
                weightCt: o.weightCt,
                shape: o.shape,
                color: o.color,
                clarity: o.clarity,
                estPricePerCt: o.estPricePerCt,
              })),
            );
          }
        }

        return rough.id;
      });

      return { id: roughId };
    } catch (e: unknown) {
      if ((e as { code?: string }).code === "23505") {
        throw new ConflictException("That rough code is already in use. Try another.");
      }
      throw e;
    }
  }

  async selectPlan(roughId: string, planId: string): Promise<{ ok: true }> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(cutPlans)
        .set({ isSelected: false })
        .where(eq(cutPlans.roughStoneId, roughId));
      await tx.update(cutPlans).set({ isSelected: true }).where(eq(cutPlans.id, planId));
    });
    return { ok: true };
  }
}
