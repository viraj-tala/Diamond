// Constants now live in the shared package so the API and web agree on enums.
// This thin re-export keeps existing `@/lib/constants` imports working.
export * from "@diamond/shared";
