import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Database } from "@diamond/db";
import { DRIZZLE } from "../../../database/database.constants";
import { authenticateDevice } from "../device.util";

/** Authenticate a request via the `x-device-token` header; sets `req.device`. */
@Injectable()
export class DeviceAuthGuard implements CanActivate {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token = req.headers["x-device-token"];
    if (!token || typeof token !== "string") {
      throw new UnauthorizedException("Missing device token");
    }
    const device = await authenticateDevice(this.db, token);
    if (!device) throw new UnauthorizedException("Invalid device token");
    req.device = device;
    return true;
  }
}
