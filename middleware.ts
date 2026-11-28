import { NextResponse, type NextRequest } from "next/server";

/**
 * 1. Visitors land on their language: /tr or /en.
 * 2. Game calls are rate-limited per address, in memory only (nothing is written down; counts vanish after a minute).
 */
const LOCALES = ["tr", "en"] as const;
const hits = new Map<string, { n: number; t: number }>();
const LIMITS: [RegExp, number][] = [[/^\/api\/card/, 20], [/^\/api\/predict\/card/, 10], [/^\/api\/daily\/start/, 30], [/^\/api\/(claim|predict\/pick|predict\/mine)/, 60], [/^\/api\/trivia\/start/, 30], [/^\/api\//, 300]];

function limited(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const rule = LIMITS.find(([re]) => re.test(path)); if (!rule || (req.method === "GET" && !path.startsWith("/api/card"))) return false;
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  const key = `${rule[0].source}|${ip}`, now = Date.now();
  if (hits.size > 20000) for (const [k, v] of hits) if (now - v.t > 60_000) hits.delete(k);
  const h = hits.get(key);
  if (!h || now - h.t > 60_000) { hits.set(key, { n: 1, t: now }); return false; }
  return ++h.n > rule[1];
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/")) {
    return limited(req) ? NextResponse.json({ error: "slow" }, { status: 429, headers: { "Retry-After": "60" } }) : NextResponse.next();
  }
  if (pathname.startsWith("/admin") || LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return NextResponse.next();
  const lang = req.headers.get("accept-language")?.toLowerCase().startsWith("tr") ? "tr" : (req.headers.get("accept-language") ?? "").toLowerCase().includes("tr") ? "tr" : "en";
  const url = req.nextUrl.clone(); url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next|icon|apple-icon|.*\\..*).*)"] };
