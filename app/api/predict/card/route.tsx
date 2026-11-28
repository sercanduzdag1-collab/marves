import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { predictionData, rpc } from "@/lib/db";
import { SITE_URL } from "@/lib/env";
import { bad, body, fail, player } from "@/lib/api";

/**
 * A player's own predictions as a 1080×1920 story card. Asked for with the nickname and its secret key, so only
 * its owner can make it; nothing is stored. After the results are out, it marks each call right or wrong.
 */
export const runtime = "nodejs";
const fonts = Promise.all([readFile(join(process.cwd(), "assets/BigShouldersDisplay.ttf")), readFile(join(process.cwd(), "assets/Manrope.ttf"))]);
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export async function POST(req: Request) {
  const b = await body(req); if (!b) return bad("forbidden", 403);
  const p = player(b); if (!p) return bad("nickname");
  const tr = b.l !== "en";
  try {
    const [mine, data] = await Promise.all([
      rpc<{ picks: Record<string, string>; score: number | null; correct: number | null; rank: number | null }>("pred_mine", { nick: p.nick, secret: p.secret }),
      predictionData(),
    ]);
    const rows = data.questions.filter((q) => mine.picks[q.id]).slice(0, 12).map((q) => {
      const o = q.options.find((x) => x.id === mine.picks[q.id]);
      const answer = data.state.revealed ? data.state.answers?.[q.id] : undefined;
      return { q: cut(tr ? q.q_tr : q.q_en, 52), pick: cut(o ? (tr ? o.tr : o.en) : "?", 34), mark: answer === undefined ? null : answer === mine.picks[q.id] };
    });
    if (!rows.length) return bad("empty", 409);
    const [display, sans] = await fonts;
    const big = rows.length <= 8;
    return new ImageResponse(
      (
        <div style={{ width: 1080, height: 1920, display: "flex", flexDirection: "column", background: "linear-gradient(160deg,#ff2d35,#ec1d24 45%,#a90f15)", color: "#fff", fontFamily: "Manrope", padding: "90px 70px", position: "relative" }}>
          <div style={{ position: "absolute", top: 0, left: 0, width: 1080, height: 1920, display: "flex", backgroundImage: "radial-gradient(rgba(0,0,0,0.25) 3px, transparent 3.5px)", backgroundSize: "22px 22px" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 44, height: 44, borderRadius: 44, border: "6px solid #000", background: "#ffd23f", display: "flex" }} />
            <div style={{ display: "flex", fontFamily: "Display", fontSize: 56, letterSpacing: 6 }}>KEHANET</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 40, fontFamily: "Display", fontSize: 104, lineHeight: 0.95, color: "#ffd23f", textShadow: "6px 6px 0 #000" }}>
            <span>{tr ? "BENİM DOOMSDAY" : "MY DOOMSDAY"}</span><span>{tr ? "KEHANETLERİM" : "PROPHECIES"}</span>
          </div>
          <div style={{ display: "flex", marginTop: 22, alignSelf: "flex-start", background: "#000", color: "#fff", padding: "10px 22px", fontSize: 36, fontWeight: 600 }}>{p.nick}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: big ? 22 : 14, marginTop: 46 }}>
            {rows.map((r, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, background: "#fff", color: "#000", border: "5px solid #000", boxShadow: "8px 8px 0 #000", padding: big ? "18px 22px" : "12px 20px" }}>
                <div style={{ display: "flex", fontFamily: "Display", fontSize: big ? 52 : 42, color: "#ec1d24", width: 64 }}>{String(i + 1).padStart(2, "0")}</div>
                <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                  <div style={{ display: "flex", fontSize: big ? 24 : 21, color: "#444" }}>{r.q}</div>
                  <div style={{ display: "flex", fontFamily: "Display", fontSize: big ? 44 : 36, marginTop: 2 }}>{r.pick.toLocaleUpperCase(tr ? "tr" : "en")}</div>
                </div>
                {r.mark !== null && <div style={{ display: "flex", width: 60, height: 60, borderRadius: 60, background: r.mark ? "#2fe07c" : "#ec1d24", border: "4px solid #000", alignItems: "center", justifyContent: "center", fontSize: 36, color: "#000", fontWeight: 600 }}>{r.mark ? "✓" : "✕"}</div>}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "auto", gap: 14 }}>
            {mine.score != null
              ? <div style={{ display: "flex", fontFamily: "Display", fontSize: 64, color: "#ffd23f", textShadow: "5px 5px 0 #000" }}>{tr ? `${mine.correct} DOĞRU · ${mine.score} PUAN` : `${mine.correct} RIGHT · ${mine.score} PTS`}</div>
              : <div style={{ display: "flex", fontFamily: "Display", fontSize: 58 }}>{tr ? "18 ARALIK'TA GÖRECEĞİZ" : "WE'LL SEE ON 18 DECEMBER"}</div>}
            <div style={{ display: "flex", background: "#ffd23f", color: "#000", border: "5px solid #000", padding: "14px 34px", fontSize: 36, fontWeight: 600 }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
            <div style={{ display: "flex", fontSize: 22, color: "rgba(255,255,255,.75)" }}>{tr ? "Resmi olmayan hayran oyunu" : "An unofficial fan game"}</div>
          </div>
        </div>
      ),
      { width: 1080, height: 1920, fonts: [{ name: "Display", data: display, weight: 800 }, { name: "Manrope", data: sans, weight: 600 }], headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) { return fail(e); }
}
