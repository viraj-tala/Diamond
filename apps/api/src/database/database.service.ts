import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createDb, type Database } from "@diamond/db";
import type { Env } from "../config/env.validation";

/**
 * Owns the single Drizzle connection pool for the process and closes it on
 * shutdown. The pool itself is provided to the rest of the app via the DRIZZLE
 * token (see database.module.ts).
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  public readonly db: Database;
  private readonly client: ReturnType<typeof createDb>["client"];

  constructor(config: ConfigService<Env, true>) {
    const url = config.get("DATABASE_URL", { infer: true });
    const isDev = config.get("NODE_ENV", { infer: true }) === "development";
    const { db, client } = createDb(url, { logger: isDev });
    this.db = db;
    this.client = client;
  }

  async onModuleDestroy() {
    await this.client.end({ timeout: 5 });
    this.logger.log("Database pool closed");
  }
}
