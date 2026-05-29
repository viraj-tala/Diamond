import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export interface CreateDbOptions {
  /** Max pool size. Defaults to 10. */
  max?: number;
  /** Log every query (drizzle logger). Defaults to false. */
  logger?: boolean;
}

/**
 * Build a Drizzle client + underlying postgres-js connection pool.
 * Callers own the lifecycle: keep a singleton per process (see DatabaseModule
 * in the API, and the dev-HMR singleton in the web app).
 */
export function createDb(url: string, opts: CreateDbOptions = {}) {
  const client = postgres(url, {
    max: opts.max ?? 10,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  const db = drizzle(client, { schema, logger: opts.logger ?? false });
  return { db, client };
}

export type Database = ReturnType<typeof createDb>["db"];
