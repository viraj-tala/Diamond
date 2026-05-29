import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { devices, type Database, type Device } from "@diamond/db";

/**
 * Device tokens are formatted "{deviceId}.{secret}" — the prefix lets us index
 * the lookup instead of scanning every device row. Returns the device when the
 * secret verifies and the device is active, otherwise null.
 */
export async function authenticateDevice(
  db: Database,
  token: string,
): Promise<Device | null> {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const deviceId = token.slice(0, dot);
  const secret = token.slice(dot + 1);
  if (!secret) return null;

  const [device] = await db.select().from(devices).where(eq(devices.id, deviceId)).limit(1);
  if (!device || !device.active) return null;

  const ok = await bcrypt.compare(secret, device.tokenHash);
  return ok ? device : null;
}
