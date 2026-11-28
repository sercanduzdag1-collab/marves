import "server-only";
import { NextResponse } from "next/server";
import { GameError } from "./db";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const KEY = /^[A-Za-z0-9_-]{32,64}$/;
export const NICK = /^[\p{L}\p{N} ._-]{2,16}$/u;
const NO_STORE = { "Cache-Control": "no-store" };

export const ok = (data: unknown, headers: HeadersInit = NO_STORE) => NextResponse.json(data, { headers });
export const bad = (error = "invalid", status = 400) => NextResponse.json({ error }, { status, headers: NO_STORE });

/** Known game refusals become their own short codes; anything else is logged and reported generically. */
const CODES: Record<string, number> = { nickname: 400, key: 400, banned: 400, invalid: 409, taken: 409, locked: 409, busy: 503, empty: 503 };
export function fail(e: unknown) {
  const m = e instanceof GameError ? e.message : "";
  if (m in CODES) return bad(m, CODES[m]);
  console.error("[api]", e instanceof Error ? e.message : e);
  return bad("error", 500);
}

/** Game calls come only from this site's own pages, as JSON. */
export async function body(req: Request): Promise<Record<string, unknown> | null> {
  const origin = req.headers.get("origin");
  if (!origin || origin !== new URL(req.url).origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) return null;
  }
  if (!req.headers.get("content-type")?.includes("application/json")) return null;
  const text = await req.text();
  if (text.length > 2000) return null;
  try { const v = JSON.parse(text); return v && typeof v === "object" && !Array.isArray(v) ? v : null; } catch { return null; }
}

export const player = (b: Record<string, unknown>) =>
  typeof b.nick === "string" && NICK.test(b.nick.trim()) && typeof b.key === "string" && KEY.test(b.key) ? { nick: b.nick.trim(), secret: b.key } : null;
export const int = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max ? (v as number) : null);
