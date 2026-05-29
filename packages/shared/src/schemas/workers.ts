import { z } from "zod";

export const createWorkerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  employeeCode: z.string().min(1),
  department: z.string().min(1),
  hourlyRate: z.number().min(0).default(0),
});
export type CreateWorkerInput = z.infer<typeof createWorkerSchema>;

export const workerLogSchema = z.object({
  date: z.string().min(1),
  piecesCompleted: z.number().int().min(0),
  recoveryPct: z.number().min(0).max(100),
  errors: z.number().int().min(0).default(0),
  machineHours: z.number().min(0).default(0),
});
export type WorkerLogInput = z.infer<typeof workerLogSchema>;

export const incentiveSchema = z.object({
  monthYear: z.string().regex(/^\d{4}-\d{2}$/),
  amount: z.number().min(0),
  basis: z.string().min(1),
});
export type IncentiveInput = z.infer<typeof incentiveSchema>;
