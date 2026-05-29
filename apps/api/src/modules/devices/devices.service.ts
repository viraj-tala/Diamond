import crypto from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import bcrypt from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import { devices, type Database } from "@diamond/db";
import type {
  CreateDeviceInput,
  CreateDeviceResponse,
  DeviceListResponse,
} from "@diamond/shared";
import { DRIZZLE } from "../../database/database.constants";

@Injectable()
export class DevicesService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async list(): Promise<DeviceListResponse> {
    const rows = await this.db
      .select({
        id: devices.id,
        name: devices.name,
        location: devices.location,
        active: devices.active,
        lastSeenAt: devices.lastSeenAt,
        createdAt: devices.createdAt,
      })
      .from(devices)
      .orderBy(desc(devices.createdAt));

    return {
      items: rows.map((d) => ({
        id: d.id,
        name: d.name,
        location: d.location,
        active: d.active,
        lastSeenAt: d.lastSeenAt ? d.lastSeenAt.toISOString() : null,
        createdAt: d.createdAt.toISOString(),
      })),
    };
  }

  async create(dto: CreateDeviceInput): Promise<CreateDeviceResponse> {
    // The plaintext secret is shown to the admin exactly once; only its hash is
    // stored. The token "{id}.{secret}" is what devices send in x-device-token.
    const secret = crypto.randomBytes(24).toString("base64url");
    const tokenHash = await bcrypt.hash(secret, 10);
    const [device] = await this.db
      .insert(devices)
      .values({ name: dto.name, location: dto.location, tokenHash })
      .returning({ id: devices.id });

    return { id: device.id, name: dto.name, token: `${device.id}.${secret}` };
  }

  async revoke(id: string): Promise<{ ok: true }> {
    await this.db.update(devices).set({ active: false }).where(eq(devices.id, id));
    return { ok: true };
  }
}
