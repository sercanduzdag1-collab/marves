"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { mediaUrl } from "@/lib/media";
import { SITE_URL } from "@/lib/env";
import { Burst } from "./Burst";
import { Countdown } from "./Countdown";

/**
 * The daily challenge: the same five questions for everyone each day, once per player, checked by the server.
 * A miss doesn't end the game; the result is a row of squares to share, and days in a row build a streak.
 */
const TIME = 15;
type Q = { n: number; total: number; diff: 1 | 2 | 3; tr: string; en: string; opts_tr: string[]; opts_en: string[]; img?: string | null };
type Result = { score: number; correct: number; pattern: string; streak: number; number: number; rank: number };
type Start = { done: true; result: Result } | { done: false; run: string; number: number; score: number; pattern: string; q: Q };
type Answer = { correct: boolean; gained: number; right: number; done: boolean; score?: number; pattern?: string; next?: Q; result?: Result };
type Me = { number: number; streak: number; played: { score: number; correct: number; pattern: string } | null };
type Top = { nickname: string; score: number; correct: number; streak: number }[];
const grid = (p: string) => p.split("").map((c) => (c === "1" ? "🟩" : "🟥")).join("");
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch {} };
/** Next midnight in Turkey, as an ISO string (Turkey is UTC+3 all year). */
const nextMidnight = () => { const now = new Date(Date.now() + 3 * 36e5); now.setUTCHours(24, 0, 0, 0); return new Date(now.getTime() - 3 * 36e5).toISOString(); };

export function Daily({ locale }: { locale: Locale }) {
  const D = DICT[locale], d = D.daily;
  const { player, ready, ask } = usePlayer();
  const [me, setMe] = useState<Me | null>(null);
  const [phase, setPhase] = useState<"intro" | "loading" | "play" | "end">("intro");
  const [run, setRun] = useState<string | null>(null);
  const [q, setQ] = useState<Q | null>(null);
  const [score, setScore] = useState(0);
  const [pattern, setPattern] = useState("");
  const [left, setLeft] = useState(TIME);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState<number | null>(null);
  const [gain, setGain] = useState<{ v: number; k: number } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [top, setTop] = useState<Top>([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  const loadTop = useCallback(() => { fetch("/api/daily/top").then((r) => (r.ok ? r.json() : [])).then((t) => setTop(Array.isArray(t) ? t : [])).catch(() => {}); }, []);
  useEffect(() => { loadTop(); }, [loadTop]);
  useEffect(() => {
    if (!player) { setMe(null); return; }
    post<Me>("/api/daily/me", player).then((m) => {
      setMe(m);
      if (m.played) { setResult({ ...m.played, streak: m.streak, number: m.number, rank: 0 }); setPattern(m.played.pattern); setScore(m.played.score); setPhase("end"); }
    }).catch(() => {});
  }, [player]);

  const start = useCallback(async () => {
    if (!player) { ask(true); return; }
    setPhase("loading"); setError("");
    try {
      const r = await post<Start>("/api/daily/start", player);
      if (r.done) { setResult(r.result); setPattern(r.result.pattern); setScore(r.result.score); setPhase("end"); loadTop(); return; }
      setRun(r.run); setQ(r.q); setScore(r.score); setPattern(r.pattern); setLeft(TIME); setPicked(null); setRight(null); setBusy(false);
      setPhase("play");
    } catch (e) {
      setError(e instanceof Error && e.message === "busy" ? D.play.busy : D.nick.error);
      setPhase("intro");
    }
  }, [player, ask, D, loadTop]);

  const answer = useCallback(async (choice: number | null) => {
    if (!run || !q || busy || phase !== "play") return;
    setBusy(true); setPicked(choice); window.clearInterval(timer.current);
    try {
      const r = await post<Answer>("/api/daily/answer", { run, n: q.n, choice });
      setRight(r.right);
      if (r.correct) { buzz(12); setGain({ v: r.gained, k: q.n }); } else buzz([60, 40, 60]);
      await new Promise((res) => setTimeout(res, r.correct ? 650 : 1300));
      if (r.done && r.result) {
        setResult(r.result); setPattern(r.result.pattern); setScore(r.result.score); setMe((m) => (m ? { ...m, streak: r.result!.streak } : m));
        setPhase("end"); loadTop();
      } else if (r.next) {
        setQ(r.next); setScore(r.score ?? 0); setPattern(r.pattern ?? ""); setPicked(null); setRight(null); setLeft(TIME);
      }
    } catch {
      setError(D.play.lost); setPhase("intro");
    } finally { setBusy(false); }
  }, [run, q, busy, phase, D.play.lost, loadTop]);

  useEffect(() => {
    if (phase !== "play" || busy) return;
    timer.current = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => window.clearInterval(timer.current);
  }, [phase, q, busy]);
  useEffect(() => { if (phase === "play" && !busy && left === 0) answer(null); }, [left, phase, busy, answer]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, dialog")) return;
      if (phase === "play" && /^[1-4]$/.test(e.key)) answer(Number(e.key) - 1);
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [phase, answer]);

  async function share() {
    if (!result) return;
    const text = `${d.shareText(result.number, grid(result.pattern), result.correct, result.streak)}\n${SITE_URL}/${locale}/daily`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch { /* closed */ }
  }

  const streak = me?.streak ?? 0;
  const dots = (
    <div className="flex justify-center gap-2" aria-label={pattern}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`size-4 border-2 border-black transition-colors ${pattern[i] === "1" ? "bg-ok" : pattern[i] === "0" ? "bg-doom" : i === pattern.length && phase === "play" ? "bg-gold" : "bg-white/15"}`} />
      ))}
    </div>
  );
  const board = (
    <div className="plate mt-10 p-5 text-left sm:p-6">
      <p className="eyebrow mb-4 text-muted">{d.board}</p>
      {top.length === 0 ? <p className="text-sm text-muted">{d.empty}</p> : (
        <ol className="divide-y divide-line">
          {top.slice(0, 10).map((r, i) => (
            <li key={r.nickname} className={`flex items-center gap-3 py-2.5 text-sm ${player && r.nickname.toLocaleLowerCase(locale) === player.nick.toLocaleLowerCase(locale) ? "text-gold" : ""}`}>
              <span className={`display tabular w-7 text-xl ${i < 3 ? "text-gold" : "text-muted"}`}>{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{r.nickname}</span>
              {r.streak > 1 && <span className="text-xs text-ember">🔥{r.streak}</span>}
              <span className="tabular text-xs text-muted">{r.correct}/5</span>
              <span className="tabular w-14 text-right font-bold">{r.score}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
  const streakBadge = (
    <p className={`mx-auto inline-flex items-center gap-2 border-[3px] border-black px-4 py-2 text-sm font-extrabold uppercase tracking-[0.15em] shadow-[4px_4px_0_#000] ${streak > 0 ? "bg-gold text-black" : "bg-white text-black"}`}>
      {streak > 0 ? <>🔥 {d.streak(streak)}</> : d.noStreak}
    </p>
  );

  if (phase === "intro" || phase === "loading") return (
    <div className="mx-auto max-w-2xl pt-12 pb-10 text-center">
      <p className="eyebrow text-doom">{d.eyebrow}{me ? ` · ${d.number(me.number)}` : ""}</p>
      <h1 className="display shine mt-4 text-[clamp(3rem,11vw,6.5rem)]">{d.title}</h1>
      <p className="mx-auto mt-4 max-w-md text-soft">{d.lead}</p>
      <div className="mt-6">{ready && player && streakBadge}</div>
      <ul className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
        {d.rules.map(([a, b]) => <li key={a} className="plate px-2 py-4"><span className="display block text-2xl text-doom sm:text-3xl">{a}</span><span className="mt-1 block text-xs text-soft">{b}</span></li>)}
      </ul>
      <div className="mt-8 flex flex-col items-center gap-3">
        <button type="button" className="btn btn-comic min-w-52" disabled={!ready || phase === "loading"} onClick={start}>{phase === "loading" ? "…" : player ? d.start : D.nick.title}</button>
        {error && <p role="alert" className="text-sm text-ember">{error}</p>}
      </div>
      {board}
    </div>
  );

  if (phase === "end" && result) return (
    <div className="mx-auto max-w-2xl pt-12 pb-10 text-center">
      <p className="eyebrow text-doom">{d.number(result.number)} · {d.done}</p>
      <div className="relative mx-auto mt-6 w-fit">
        <p className="display ink tabular text-[clamp(5rem,20vw,9rem)] leading-none text-white">{result.correct}<span className="text-gold">/5</span></p>
      </div>
      <div className="mt-5">{dots}</div>
      <p className="mt-4 text-soft">{score} {D.board.points}{result.rank ? <> · <span className="font-bold text-gold">{d.rank(result.rank)}</span></> : null}</p>
      <div className="mt-6">{result.streak > 0 ? <p className="mx-auto inline-flex items-center gap-2 border-[3px] border-black bg-gold px-4 py-2 text-sm font-extrabold uppercase tracking-[0.15em] text-black shadow-[4px_4px_0_#000]">🔥 {d.streak(result.streak)}</p> : null}</div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-comic" onClick={share}>{copied ? d.copied : d.share}</button>
      </div>
      <div className="plate mx-auto mt-10 max-w-md p-5">
        <p className="text-sm text-soft">{d.tomorrow}</p>
        <div className="mt-4"><Countdown to={nextMidnight()} units={D.units} done="" size="sm" /></div>
      </div>
      {board}
    </div>
  );

  if (!q) return null;
  const opts = locale === "tr" ? q.opts_tr : q.opts_en;
  const late = left <= 5;
  return (
    <div className="mx-auto max-w-2xl pt-8 pb-10">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted">{d.question}</p>
          <p className="display tabular text-4xl">{q.n + 1}<span className="text-xl text-muted">/{q.total}</span></p>
        </div>
        {dots}
        <div className="relative text-right">
          <p className="eyebrow text-muted">{d.score}</p>
          <p className="display tabular text-4xl">{score}</p>
          {gain && <div key={`pow-${gain.k}`} className="pointer-events-none absolute -left-24 -top-6 z-20 animate-[pop_.5s_cubic-bezier(.2,.9,.3,1.3)_both,intro-out_.3s_ease_.9s_forwards]"><Burst text={`+${gain.v}`} className="size-24 -rotate-12" /></div>}
        </div>
      </div>
      <div key={q.n} className={`plate slash rise relative overflow-hidden p-6 sm:p-8 ${picked !== null && right !== null && picked !== right ? "shake" : ""} ${late ? "border-ember/40" : "plate-glow"}`}>
        <div className="absolute inset-x-0 top-0 h-1 bg-white/5">
          <div key={`${q.n}-bar`} className={`timer-bar h-full ${late ? "bg-ember" : "bg-doom"}`} style={{ animationDuration: `${TIME}s`, animationPlayState: busy ? "paused" : "running" }} />
        </div>
        {q.img && (
          // eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel; already sized
          <img src={mediaUrl(q.img)} alt="" className="mb-5 aspect-video w-full rounded-xl border border-line-strong object-cover" />
        )}
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-bold leading-snug sm:text-2xl">{locale === "tr" ? q.tr : q.en}</h2>
          <span className={`display tabular grid size-12 shrink-0 place-items-center rounded-full border text-2xl ${late ? "border-ember text-ember" : "border-line-strong"}`}>{left}</span>
        </div>
        <div className="mt-6 grid gap-2.5">
          {opts.map((o, i) => {
            const isRight = right === i, isPicked = picked === i;
            const state = isRight ? "border-ok bg-ok/15 text-ok" : isPicked && right !== null ? "border-doom bg-doom/20 text-doom" : isPicked ? "border-doom/70 bg-doom/10" : "border-line-strong hover:-translate-y-0.5 hover:border-gold";
            return (
              <button key={`${q.n}-${i}`} type="button" disabled={busy} onClick={() => answer(i)}
                className={`rise group flex items-center gap-4 rounded-2xl border px-4 py-3.5 text-left font-semibold transition-all duration-200 ${state}`} style={{ animationDelay: `${i * 45}ms` }}>
                <span className="display grid size-8 shrink-0 place-items-center rounded-lg border border-current/40 text-lg opacity-80">{"ABCD"[i]}</span>
                <span className="min-w-0">{o}</span>
              </button>
            );
          })}
        </div>
        {right !== null && <p className={`pop mt-5 text-center text-sm font-extrabold uppercase tracking-[0.2em] ${picked === right ? "text-ok" : "text-doom"}`}>{picked === right ? d.right : picked === null ? d.timeUp : d.wrong}</p>}
      </div>
      <p className="mt-5 text-xs text-muted">{player?.nick}{streak > 0 && <> · 🔥 {d.streak(streak)}</>}</p>
    </div>
  );
}
