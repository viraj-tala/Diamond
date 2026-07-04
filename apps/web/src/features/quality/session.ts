"use client";

const STORAGE_KEY = "lustra.qc.session.v1";

export interface QcSession {
  /** Display label, e.g. "Tray 5 · Lot L-042". */
  label: string;
  /** Stone IDs the operator plans to inspect this session. Empty = any stone. */
  stoneIds: string[];
  /** ms since epoch. */
  startedAt: number;
}

export function readSession(): QcSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as QcSession;
    if (typeof parsed.label !== "string" || !Array.isArray(parsed.stoneIds)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSession(session: QcSession): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}
