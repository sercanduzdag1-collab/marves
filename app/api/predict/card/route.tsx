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
  const wide = b.f === "x";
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
    const fontList = [{ name: "Display", data: display, weight: 800 as const }, { name: "Manrope", data: sans, weight: 600 as const }];
    // X (Twitter): a 16:9 card that the timeline shows uncropped; picks in two columns.
    if (wide) {
      const half = Math.ceil(rows.length / 2), cols = [rows.slice(0, half), rows.slice(half)].filter((c) => c.length);
      return new ImageResponse(
        (
          <div style={{ width: 1600, height: 900, display: "flex", background: "linear-gradient(160deg,#ff2d35,#ec1d24 45%,#a90f15)", color: "#fff", fontFamily: "Manrope", padding: "60px 64px", gap: 48, position: "relative" }}>
            <div style={{ position: "absolute", top: 0, left: 0, width: 1600, height: 900, display: "flex", backgroundImage: "radial-gradient(rgba(0,0,0,0.25) 3px, transparent 3.5px)", backgroundSize: "22px 22px" }} />
            <div style={{ display: "flex", flexDirection: "column", width: 430 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ width: 34, height: 34, borderRadius: 34, border: "5px solid #000", background: "#ffd23f", display: "flex" }} />
                <div style={{ display: "flex", fontFamily: "Display", fontSize: 44, letterSpacing: 5 }}>KEHANET</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", marginTop: 34, fontFamily: "Display", fontSize: 84, lineHeight: 0.95, color: "#ffd23f", textShadow: "5px 5px 0 #000" }}>
                <span>{tr ? "BENİM" : "MY"}</span><span>DOOMSDAY</span><span>{tr ? "KEHANETLERİM" : "PROPHECIES"}</span>
              </div>
              <div style={{ display: "flex", marginTop: 22, alignSelf: "flex-start", background: "#000", padding: "8px 18px", fontSize: 30, fontWeight: 600 }}>{p.nick}</div>
              <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 12 }}>
                {mine.score != null
                  ? <div style={{ display: "flex", fontFamily: "Display", fontSize: 50, color: "#ffd23f", textShadow: "4px 4px 0 #000" }}>{tr ? `${mine.correct} DOĞRU · ${mine.score} PUAN` : `${mine.correct} RIGHT · ${mine.score} PTS`}</div>
                  : <div style={{ display: "flex", fontFamily: "Display", fontSize: 44 }}>{tr ? "18 ARALIK'TA GÖRECEĞİZ" : "WE'LL SEE ON 18 DECEMBER"}</div>}
                <div style={{ display: "flex", alignSelf: "flex-start", background: "#ffd23f", color: "#000", border: "4px solid #000", padding: "10px 22px", fontSize: 28, fontWeight: 600 }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
              </div>
            </div>
            <div style={{ display: "flex", flex: 1, gap: 22 }}>
              {cols.map((col, c) => (
                <div key={c} style={{ display: "flex", flexDirection: "column", flex: 1, gap: 14, justifyContent: "center" }}>
                  {col.map((r, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, background: "#fff", color: "#000", border: "4px solid #000", boxShadow: "6px 6px 0 #000", padding: "10px 16px" }}>
                      <div style={{ display: "flex", fontFamily: "Display", fontSize: 38, color: "#ec1d24", width: 46 }}>{String(c * half + i + 1).padStart(2, "0")}</div>
                      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                        <div style={{ display: "flex", fontSize: 17, color: "#444" }}>{cut(r.q, 40)}</div>
                        <div style={{ display: "flex", fontFamily: "Display", fontSize: 30 }}>{cut(r.pick, 24).toLocaleUpperCase(tr ? "tr" : "en")}</div>
                      </div>
                      {r.mark !== null && <div style={{ display: "flex", width: 44, height: 44, borderRadius: 44, background: r.mark ? "#2fe07c" : "#ec1d24", border: "3px solid #000", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 600 }}>{r.mark ? "✓" : "✕"}</div>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ),
        { width: 1600, height: 900, fonts: fontList, headers: { "Cache-Control": "no-store" } },
      );
    }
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
