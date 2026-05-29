import { createDb } from "@diamond/db";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

declare global {
  // eslint-disable-next-line no-var
  var __dbInstance: ReturnType<typeof createDb> | undefined;
}

// Reuse a single connection pool across Next.js HMR reloads in development.
const instance =
  global.__dbInstance ??
  createDb(process.env.DATABASE_URL, {
    max: process.env.NODE_ENV === "production" ? 10 : 5,
    logger: process.env.NODE_ENV === "development",
  });

if (process.env.NODE_ENV !== "production") global.__dbInstance = instance;

export const db = instance.db;
export type DB = typeof db;

// Re-export the schema tables + types so `import { db, stones } from "@/db"`
// keeps working across the (not-yet-migrated) server components.
export * from "@diamond/db";
