import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { Database } from "@diamond/db";
import type { AuthUser } from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";
import type { Env } from "../../config/env.validation";
import { authenticateDevice } from "../auth/device.util";
import type { JwtPayload } from "../auth/strategies/jwt.strategy";

/**
 * Scans come from two kinds of clients: IoT devices (x-device-token) and
 * logged-in users (Bearer JWT). This guard accepts either, attaching
 * `req.device` or `req.user` for the handler.
 */
@Injectable()
export class ScanAuthGuard implements CanActivate {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();

    const deviceToken = req.headers["x-device-token"];
    if (typeof deviceToken === "string" && deviceToken.length > 0) {
      const device = await authenticateDevice(this.db, deviceToken);
      if (!device) throw new UnauthorizedException("Invalid device token");
      req.device = device;
      return true;
    }

    const auth = req.headers["authorization"];
    if (typeof auth === "string" && auth.startsWith("Bearer ")) {
      try {
        const payload = await this.jwt.verifyAsync<JwtPayload>(auth.slice(7), {
          secret: this.config.get("JWT_SECRET", { infer: true }),
        });
        req.user = {
          id: payload.sub,
          email: payload.email,
          name: payload.name,
          role: payload.role,
        } satisfies AuthUser;
        return true;
      } catch {
        throw new UnauthorizedException("Invalid token");
      }
    }

    throw new UnauthorizedException("Unauthorized");
  }
}
