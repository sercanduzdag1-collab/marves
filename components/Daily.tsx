"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { mediaUrl } from "@/lib/media";
import { Fact } from "./Trivia";
import { catLabel } from "@/lib/categories";
import { SITE_URL } from "@/lib/env";
import { Burst } from "./Burst";
import { Countdown } from "./Countdown";

/**
 * The daily challenge: the same five questions for everyone each day, once per player, checked by the server.
 * A miss doesn't end the game; the result is a row of squares to share, and days in a row build a streak.
 */
const TIME = 15;
type Q = { n: number; total: number; diff: 1 | 2 | 3; tr: string; en: string; opts_tr: string[]; opts_en: string[]; img?: string | null; cat?: string | null };
type Result = { score: number; correct: number; pattern: string; streak: number; number: number; rank: number };
type Start = { done: true; result: Result } | { done: false; run: string; number: number; score: number; pattern: string; q: Q };
type Answer = { correct: boolean; gained: number; right: number; done: boolean; score?: number; pattern?: string; next?: Q; result?: Result; fact_tr?: string | null; fact_en?: string | null };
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
  // After each answer: the outcome and its fact, until the player moves on.
  const [reveal, setReveal] = useState<{ fact: string | null; go: () => void; last: boolean } | null>(null);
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
      if (r.pattern !== undefined) setPattern(r.pattern); else if (r.result) setPattern(r.result.pattern);
      if (r.score !== undefined) setScore(r.score);
      const go = () => {
        setReveal(null);
        if (r.done && r.result) {
          setResult(r.result); setPattern(r.result.pattern); setScore(r.result.score); setMe((m) => (m ? { ...m, streak: r.result!.streak } : m));
          setPhase("end"); loadTop();
        } else if (r.next) {
          setQ(r.next); setPicked(null); setRight(null); setLeft(TIME);
        }
      };
      const fact = (locale === "tr" ? r.fact_tr : r.fact_en) ?? null;
      // With a fact to read, the player moves on when ready; without one, the game moves on by itself.
      if (fact) setReveal({ fact, go, last: !!r.done });
      else { await new Promise((res) => setTimeout(res, r.correct ? 650 : 1300)); go(); }
    } catch {
      setError(D.play.lost); setPhase("intro");
    } finally { setBusy(false); }
  }, [run, q, busy, phase, D.play.lost, loadTop, locale]);

  useEffect(() => {
    if (phase !== "play" || busy || reveal) return;
    timer.current = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => window.clearInterval(timer.current);
  }, [phase, q, busy, reveal]);
  useEffect(() => { if (phase === "play" && !busy && !reveal && left === 0) answer(null); }, [left, phase, busy, reveal, answer]);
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
        <span key={i} className={`hex size-5 transition-colors ${pattern[i] === "1" ? "bg-ok" : pattern[i] === "0" ? "bg-doom" : i === pattern.length && phase === "play" ? "bg-gold" : "bg-white/15"}`} />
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
    <p className={`mx-auto inline-flex items-center gap-2 px-5 py-2 text-sm font-extrabold uppercase tracking-[0.15em] [clip-path:polygon(10px_0,100%_0,calc(100%-10px)_100%,0_100%)] ${streak > 0 ? "tone-gold" : "tone-violet"}`}>
      {streak > 0 ? <>🔥 {d.streak(streak)}</> : d.noStreak}
    </p>
  );

  if (phase === "intro" || phase === "loading") return (
    <div className="mx-auto max-w-2xl pt-12 pb-10 text-center">
      <p className="eyebrow text-doom">{d.eyebrow}{me ? ` · ${d.number(me.number)}` : ""}</p>
      <h1 className="display ink mt-4 text-white text-[clamp(3rem,11vw,6.5rem)]">{d.title}</h1>
      <p className="mx-auto mt-4 max-w-md text-soft">{d.lead}</p>
      <div className="mt-6">{ready && player && streakBadge}</div>
      <ul className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
        {d.rules.map(([a, b], k) => <li key={a} className={`panel px-2 py-4 ${["tone-gold", "tone-red", "tone-cyan"][k]}`}><span className="display block text-2xl sm:text-3xl">{a}</span><span className="mt-1 block text-xs font-semibold opacity-75">{b}</span></li>)}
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
      <div className="mt-6">{result.streak > 0 ? <p className="mx-auto inline-flex items-center gap-2 px-5 py-2 text-sm font-extrabold uppercase tracking-[0.15em] tone-gold [clip-path:polygon(10px_0,100%_0,calc(100%-10px)_100%,0_100%)]">🔥 {d.streak(result.streak)}</p> : null}</div>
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
        <div className="flex flex-col items-center gap-2">
          {dots}
          {catLabel(q.cat, locale) && <span className="bg-white/10 px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-soft [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">{catLabel(q.cat, locale)}</span>}
        </div>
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
          <span className={`clock tabular ${late ? "clock-late" : ""}`}>{left}</span>
        </div>
        <div className="mt-6 grid gap-2.5">
          {opts.map((o, i) => {
            const isRight = right === i, isPicked = picked === i;
            const state = isRight ? "opt-right" : isPicked && right !== null ? "opt-wrong" : isPicked ? "opt-picked" : "";
            return (
              <button key={`${q.n}-${i}`} type="button" disabled={busy} onClick={() => answer(i)}
                className={`opt rise ${state}`} style={{ animationDelay: `${i * 45}ms` }}>
                <span className="opt-key">{"ABCD"[i]}</span>
                <span className="min-w-0">{o}</span>
              </button>
            );
          })}
        </div>
        {right !== null && <p className={`pop mt-5 text-center text-sm font-extrabold uppercase tracking-[0.2em] ${picked === right ? "text-ok" : "text-doom"}`}>{picked === right ? d.right : picked === null ? d.timeUp : d.wrong}</p>}
        {reveal && (
          <>
            <Fact text={reveal.fact} label={D.extra.fact} />
            <button type="button" autoFocus onClick={reveal.go} className="btn btn-gold mt-5 w-full">{reveal.last ? D.extra.result : D.extra.next} ▸</button>
          </>
        )}
      </div>
      <p className="mt-5 text-xs text-muted">{player?.nick}{streak > 0 && <> · 🔥 {d.streak(streak)}</>}</p>
    </div>
  );
}
