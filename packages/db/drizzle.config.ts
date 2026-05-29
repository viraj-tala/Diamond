import type { Config } from "drizzle-kit";

// DATABASE_URL is injected by the package scripts via `dotenv -e ../../.env`
// (the monorepo root .env is the single source of truth).
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required (see .env.example)");
}

export default {
  schema: "./src/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
  strict: true,
  verbose: true,
} satisfies Config;
