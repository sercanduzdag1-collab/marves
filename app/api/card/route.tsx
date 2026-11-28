import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { rpc } from "@/lib/db";
import { SITE_URL } from "@/lib/env";
import { UUID } from "@/lib/api";

/** A finished run as a 1080×1920 story card. The score comes from the database, never from the address. */
export const runtime = "nodejs";
const fonts = Promise.all([
  readFile(join(process.cwd(), "assets/BigShouldersDisplay.ttf")),
  readFile(join(process.cwd(), "assets/Manrope.ttf")),
]);

export async function GET(req: Request) {
  const u = new URL(req.url);
  const run = u.searchParams.get("run") ?? "", tr = u.searchParams.get("l") !== "en";
  if (!UUID.test(run)) return new Response("bad", { status: 400 });
  const rows = await rpc<{ nickname: string; score: number; answered: number }[]>("trivia_result", { run }).catch(() => []);
  const r = rows[0]; if (!r) return new Response("not found", { status: 404 });
  const [display, sans] = await fonts;
  const G = "#3cf08e";
  const ring = (s: number, o: number, dash = false) => (
    <div style={{ display: "flex", position: "absolute", left: 540 - s / 2, top: 760 - s / 2, width: s, height: s, borderRadius: s, border: `${dash ? 3 : 2}px ${dash ? "dashed" : "solid"} rgba(60,240,142,${o})` }} />
  );
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: 1080, height: 1920, flexDirection: "column", alignItems: "center", background: "#050807", color: "#e8f0ea", fontFamily: "Manrope", position: "relative" }}>
        <div style={{ display: "flex", position: "absolute", inset: 0, background: "radial-gradient(900px 900px at 540px 760px, rgba(60,240,142,0.28), rgba(5,8,7,0) 70%)" }} />
        {ring(980, 0.18, true)}{ring(820, 0.35)}{ring(640, 0.22, true)}{ring(470, 0.5)}
        <div style={{ display: "flex", marginTop: 120, alignItems: "center", gap: 22 }}>
          <div style={{ display: "flex", width: 46, height: 46, borderRadius: 46, border: `4px solid ${G}`, alignItems: "center", justifyContent: "center" }}><div style={{ display: "flex", width: 14, height: 14, borderRadius: 14, background: G }} /></div>
          <div style={{ display: "flex", fontFamily: "Display", fontSize: 64, letterSpacing: 8 }}>KEHANET</div>
        </div>
        <div style={{ display: "flex", marginTop: 18, fontSize: 28, letterSpacing: 10, color: G }}>{tr ? "SONSUZ MOD" : "ENDLESS MODE"}</div>
        <div style={{ display: "flex", position: "absolute", top: 560, width: 1080, flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: "Display", fontSize: 330, lineHeight: 1, color: G, textShadow: "0 0 60px rgba(60,240,142,0.6)" }}>{r.score}</div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 10, color: "#a8b7ad" }}>{tr ? `${r.answered} soru bildim` : `${r.answered} right answers`}</div>
        </div>
        <div style={{ display: "flex", position: "absolute", top: 1260, flexDirection: "column", alignItems: "center", width: 1080 }}>
          <div style={{ display: "flex", fontSize: 34, color: "#627168", letterSpacing: 6 }}>{tr ? "OYUNCU" : "PLAYER"}</div>
          <div style={{ display: "flex", fontFamily: "Display", fontSize: 96, marginTop: 8 }}>{r.nickname.toLocaleUpperCase(tr ? "tr" : "en")}</div>
          <div style={{ display: "flex", fontFamily: "Display", fontSize: 76, marginTop: 70, textAlign: "center", lineHeight: 1 }}>{tr ? "DOOMSDAY'E HAZIR MISIN?" : "READY FOR DOOMSDAY?"}</div>
        </div>
        <div style={{ display: "flex", position: "absolute", bottom: 120, flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 600, color: G, padding: "18px 40px", border: `2px solid ${G}`, borderRadius: 80 }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
          <div style={{ display: "flex", fontSize: 22, color: "#627168" }}>{tr ? "Resmi olmayan hayran oyunu" : "An unofficial fan game"}</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: [{ name: "Display", data: display, weight: 800 }, { name: "Manrope", data: sans, weight: 600 }],
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Robots-Tag": "noindex" } },
  );
}
