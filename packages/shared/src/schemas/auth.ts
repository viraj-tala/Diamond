import { z } from "zod";
import { ROLES } from "../constants";

const SELECTABLE_ROLES = ROLES.filter((r) => r !== "ADMIN") as [string, ...string[]];

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(SELECTABLE_ROLES),
});
export type RegisterInput = z.infer<typeof registerSchema>;
