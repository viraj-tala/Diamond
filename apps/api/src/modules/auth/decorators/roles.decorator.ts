import { SetMetadata } from "@nestjs/common";
import type { Role } from "@diamond/shared";

export const ROLES_KEY = "roles";

/** Restrict a route to the given roles (ADMIN always allowed). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
