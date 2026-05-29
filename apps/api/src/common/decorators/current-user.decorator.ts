import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { AuthUser } from "@diamond/shared";

/**
 * Inject the authenticated user (set by JwtStrategy) into a handler.
 * `@CurrentUser() user: AuthUser` or `@CurrentUser('id') id: string`.
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = req.user;
    return data ? user?.[data] : user;
  },
);
