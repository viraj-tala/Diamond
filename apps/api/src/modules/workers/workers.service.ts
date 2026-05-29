import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import bcrypt from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import {
  incentives,
  users,
  workerDailyLogs,
  workers,
  type Database,
} from "@diamond/db";
import type {
  CreateWorkerInput,
  CreateWorkerResponse,
  IncentiveInput,
  WorkerDetail,
  WorkerListResponse,
  WorkerLogInput,
} from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";

interface DailyLog {
  piecesCompleted: number;
  recoveryPct: number;
  errors: number;
  machineHours: number;
}

function computeStats(logs: DailyLog[]) {
  const totalPieces = logs.reduce((a, l) => a + l.piecesCompleted, 0);
  const avgRecovery = logs.length
    ? logs.reduce((a, l) => a + l.recoveryPct, 0) / logs.length
    : 0;
  const totalErrors = logs.reduce((a, l) => a + l.errors, 0);
  const totalHours = logs.reduce((a, l) => a + l.machineHours, 0);
  const efficiency = logs.length
    ? Math.max(0, Math.min(100, avgRecovery - (totalErrors / Math.max(1, totalPieces)) * 100))
    : 0;
  return { totalPieces, avgRecovery, totalErrors, totalHours, efficiency };
}

@Injectable()
export class WorkersService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async list(): Promise<WorkerListResponse> {
    const all = await this.db.query.workers.findMany({
      orderBy: [desc(workers.joinDate)],
      with: {
        user: { columns: { name: true, email: true } },
        dailyLogs: { orderBy: [desc(workerDailyLogs.date)], limit: 30 },
      },
    });

    return {
      items: all.map((w) => ({
        id: w.id,
        name: w.user.name,
        email: w.user.email,
        employeeCode: w.employeeCode,
        department: w.department,
        ...computeStats(w.dailyLogs),
      })),
    };
  }

  async detail(id: string): Promise<WorkerDetail> {
    const w = await this.db.query.workers.findFirst({
      where: eq(workers.id, id),
      with: {
        user: true,
        dailyLogs: { orderBy: [desc(workerDailyLogs.date)], limit: 30 },
        incentives: { orderBy: [desc(incentives.monthYear)] },
      },
    });
    if (!w) throw new NotFoundException("Worker not found");

    const stats = computeStats(w.dailyLogs);
    const totalIncentive = w.incentives.reduce((a, i) => a + i.amount, 0);

    return {
      id: w.id,
      name: w.user.name,
      email: w.user.email,
      employeeCode: w.employeeCode,
      department: w.department,
      joinDate: w.joinDate.toISOString(),
      hourlyRate: w.hourlyRate,
      totalPieces: stats.totalPieces,
      avgRecovery: stats.avgRecovery,
      totalIncentive,
      dailyLogs: w.dailyLogs.map((l) => ({
        id: l.id,
        date: l.date.toISOString(),
        piecesCompleted: l.piecesCompleted,
        recoveryPct: l.recoveryPct,
        errors: l.errors,
        machineHours: l.machineHours,
      })),
      incentives: w.incentives.map((i) => ({
        id: i.id,
        monthYear: i.monthYear,
        amount: i.amount,
        basis: i.basis,
        paid: i.paid,
      })),
    };
  }

  async create(dto: CreateWorkerInput): Promise<CreateWorkerResponse> {
    const email = dto.email.toLowerCase();
    try {
      const workerId = await this.db.transaction(async (tx) => {
        const [existingUser] = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        if (existingUser) throw new ConflictException("Email already in use");

        const [existingCode] = await tx
          .select({ id: workers.id })
          .from(workers)
          .where(eq(workers.employeeCode, dto.employeeCode))
          .limit(1);
        if (existingCode) throw new ConflictException("Employee code already in use");

        const [user] = await tx
          .insert(users)
          .values({
            name: dto.name,
            email,
            password: await bcrypt.hash(dto.password, 10),
            role: "WORKER",
          })
          .returning({ id: users.id });

        const [worker] = await tx
          .insert(workers)
          .values({
            userId: user.id,
            employeeCode: dto.employeeCode,
            department: dto.department,
            hourlyRate: dto.hourlyRate,
          })
          .returning({ id: workers.id });

        return worker.id;
      });

      return { id: workerId };
    } catch (e: unknown) {
      if (e instanceof ConflictException) throw e;
      if ((e as { code?: string }).code === "23505") {
        throw new ConflictException("Email or employee code already in use");
      }
      throw e;
    }
  }

  async addLog(workerId: string, dto: WorkerLogInput): Promise<{ ok: true }> {
    await this.db
      .insert(workerDailyLogs)
      .values({
        workerId,
        date: new Date(dto.date),
        piecesCompleted: dto.piecesCompleted,
        recoveryPct: dto.recoveryPct,
        errors: dto.errors,
        machineHours: dto.machineHours,
      })
      .onConflictDoUpdate({
        target: [workerDailyLogs.workerId, workerDailyLogs.date],
        set: {
          piecesCompleted: dto.piecesCompleted,
          recoveryPct: dto.recoveryPct,
          errors: dto.errors,
          machineHours: dto.machineHours,
        },
      });
    return { ok: true };
  }

  async addIncentive(workerId: string, dto: IncentiveInput): Promise<{ ok: true }> {
    await this.db
      .insert(incentives)
      .values({
        workerId,
        monthYear: dto.monthYear,
        amount: dto.amount,
        basis: dto.basis,
      })
      .onConflictDoUpdate({
        target: [incentives.workerId, incentives.monthYear],
        set: { amount: dto.amount, basis: dto.basis },
      });
    return { ok: true };
  }
}
