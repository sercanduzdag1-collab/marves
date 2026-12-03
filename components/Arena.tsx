"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { ACCENT, ModeArt } from "./ModeArt";

/**
 * Doomsday Challenge, Multiverse Mystery and Battle Quiz, played against the server: it picks the questions,
 * shuffles the options, keeps the answers, times each reply and keeps the score. One screen, three rule sets.
 */
export type ArenaMode = "doomsday" | "mystery" | "battle";
type Q = {
  n: number; total: number; limit: number | null; tr?: string | null; en?: string | null; kind?: string | null;
  clues?: number; worth?: number | null; clues_tr?: string[]; clues_en?: string[]; opts_tr: string[]; opts_en: string[];
};
type Result = {
  score: number; correct: number; total: number; accuracy: number; streak: number; secs: number; max: number; grade: string;
  prev: number | null; record: boolean; rank: number | null; vs: { nick: string; score: number; correct: number } | null; outcome: "win" | "loss" | "draw" | null;
};
type Answer = { correct: boolean; gained: number; right: number; score: number; streak: number; done: boolean; next?: Q; result?: Result };
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch {} };

export function Arena({ locale, mode, vs: vsParam }: { locale: Locale; mode: ArenaMode; vs?: string | null }) {
  const D = DICT[locale], g = D.game, info = g.modes[mode];
  const { player, ready, ask } = usePlayer();
  const [phase, setPhase] = useState<"intro" | "loading" | "play" | "end">("intro");
  const [vs, setVs] = useState<string | null>(vsParam ?? null);
  const [rival, setRival] = useState<{ nick: string; score: number } | null>(null);
  const [run, setRun] = useState<string | null>(null);
  const [q, setQ] = useState<Q | null>(null);
  const [left, setLeft] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pattern, setPattern] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState<number | null>(null);
  const [fb, setFb] = useState<{ ok: boolean; gained: number; timeUp: boolean; text: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const L = (tr?: string | null, en?: string | null) => (locale === "tr" ? tr : en) ?? "";

  // A challenge link: show who set the score before the match starts.
  useEffect(() => {
    if (!vs) { setRival(null); return; }
    fetch(`/api/modes/peek?run=${vs}`).then((r) => r.json()).then((r) => (r && r.nick ? setRival(r) : (setVs(null), setError(g.gone)))).catch(() => {});
  }, [vs, g.gone]);
  useEffect(() => { if (phase === "end" || phase === "play") window.scrollTo({ top: 0 }); }, [phase]);

  const start = useCallback(async () => {
    if (!player) { ask(true); return; }
    setPhase("loading"); setError("");
    try {
      const r = await post<{ run: string; q: Q }>("/api/modes/start", { ...player, mode, vs });
      setRun(r.run); setQ(r.q); setLeft(r.q.limit ?? 0); setScore(0); setStreak(0); setPattern([]); setPicked(null); setRight(null); setFb(null);
      setResult(null); setBusy(false); setCopied(false); setPhase("play");
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      setError(m === "busy" ? g.busy : m === "taken" ? D.nick.taken : m === "invalid" && vs ? g.gone : D.nick.error);
      if (m === "invalid" && vs) setVs(null);
      setPhase("intro");
    }
  }, [player, ask, mode, vs, g.busy, g.gone, D.nick]);

  const answer = useCallback(async (choice: number | null) => {
    if (!run || !q || busy || phase !== "play") return;
    setBusy(true); setPicked(choice); window.clearInterval(timer.current);
    try {
      const r = await post<Answer>("/api/modes/answer", { run, n: q.n, choice });
      const opts = locale === "tr" ? q.opts_tr : q.opts_en;
      setRight(r.right); setScore(r.score); setStreak(r.streak); setPattern((p) => [...p, r.correct]);
      setFb({ ok: r.correct, gained: r.gained, timeUp: choice === null, text: r.correct ? null : opts[r.right] ?? null });
      buzz(r.correct ? 12 : [60, 40, 60]);
      await new Promise((res) => setTimeout(res, r.correct ? 900 : mode === "mystery" ? 2000 : 1600));
      if (r.done && r.result) { setResult(r.result); setPhase("end"); setVs(null); }
      else if (r.next) { setQ(r.next); setLeft(r.next.limit ?? 0); setPicked(null); setRight(null); setFb(null); }
    } catch {
      setError(g.lost); setPhase("intro");
    } finally { setBusy(false); }
  }, [run, q, busy, phase, locale, mode, g.lost]);

  const clue = useCallback(async () => {
    if (!run || !q || busy || picked !== null || (q.clues ?? 4) >= 4) return;
    setBusy(true);
    try { setQ(await post<Q>("/api/modes/clue", { run, n: q.n })); } catch {} finally { setBusy(false); }
  }, [run, q, busy, picked]);

  // The clock, for modes that have one.
  useEffect(() => {
    if (phase !== "play" || busy || picked !== null || !q?.limit) return;
    timer.current = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => window.clearInterval(timer.current);
  }, [phase, q, busy, picked]);
  useEffect(() => { if (phase === "play" && q?.limit && !busy && picked === null && left === 0) answer(null); }, [left, phase, q, busy, picked, answer]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, dialog")) return;
      if (phase === "play" && q && /^[1-4]$/.test(e.key) && Number(e.key) <= q.opts_tr.length) answer(Number(e.key) - 1);
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [phase, q, answer]);

  async function challenge() {
    if (!run) return;
    const url = `${location.origin}/${locale}/play/battle?vs=${run}`;
    try {
      if (navigator.share) { await navigator.share({ url, title: "MARVES · Battle Quiz", text: g.vs(player?.nick ?? "", result?.score ?? 0) }); return; }
      await navigator.clipboard.writeText(url); setCopied(true);
    } catch { /* closed the share sheet */ }
  }

  const accent = { "--accent": ACCENT[mode] } as React.CSSProperties;
  const back = <Link href={`/${locale}/play`} className="inline-flex items-center gap-1 text-sm font-semibold text-white/60 hover:text-white">‹ {g.back}</Link>;

  if (phase === "intro" || phase === "loading") return (
    <div style={accent} className="mx-auto max-w-2xl pt-6 pb-10">
      {back}
      <div className="g-panel g-panel-accent mt-4 overflow-hidden">
        <div className="relative h-40 sm:h-52">
          <ModeArt mode={mode} className="absolute inset-0 size-full" />
          <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,#0c1018_100%)]" />
          {mode === "doomsday" && <span className="mode-tag absolute left-4 top-4">{g.event}</span>}
        </div>
        <div className="p-5 pt-0 sm:p-7 sm:pt-0">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{info.name}</h1>
          <p className="mt-2 text-white/70">{info.desc}</p>
          {rival && <p className="mt-4 rounded-xl bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] px-4 py-3 text-sm font-semibold">{g.vs(rival.nick, rival.score)}</p>}
          <ul className="mt-5 grid grid-cols-3 gap-2">
            {info.rules.map(([a, b]) => (
              <li key={a} className="rounded-xl bg-white/[0.05] px-2 py-3 text-center">
                <span className="block text-base font-extrabold sm:text-lg" style={{ color: ACCENT[mode] }}>{a}</span>
                <span className="mt-0.5 block text-[0.7rem] leading-tight text-white/60">{b}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <button type="button" className="g-btn g-btn-main sm:min-w-48" disabled={!ready || phase === "loading"} onClick={start}>{phase === "loading" ? "…" : player ? g.start : D.nick.title}</button>
            {ready && player && <p className="text-xs text-white/50">{D.nick.signedAs}: <button type="button" className="font-semibold text-white/80 underline-offset-4 hover:underline" onClick={() => ask(true)}>{player.nick}</button></p>}
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-ember">{error}</p>}
        </div>
      </div>
    </div>
  );

  if (phase === "end" && result) {
    const stats: [string, string][] = [
      [g.correct, `${result.correct}/${result.total}`], [g.accuracy, locale === "tr" ? `%${result.accuracy}` : `${result.accuracy}%`],
      [g.streakBest, String(result.streak)], [g.secs, `${result.secs} ${locale === "tr" ? "sn" : "s"}`],
    ];
    return (
      <div style={accent} className="mx-auto max-w-2xl pt-6 pb-10">
        {back}
        <div className="g-panel g-panel-accent rise mt-4 overflow-hidden">
          <div className="relative h-24 sm:h-28">
            <ModeArt mode={mode} className="absolute inset-0 size-full opacity-70" />
            <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,#0c1018_100%)]" />
            <p className="absolute bottom-2 left-5 text-xs font-bold uppercase tracking-[0.2em] text-white/80"><span lang="en">{info.name}</span> · {g.result}</p>
          </div>
          <div className="p-5 sm:p-7">
            {result.outcome && result.vs && (
              <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-white/[0.05] px-4 py-3">
                <span className="text-lg font-extrabold" style={{ color: result.outcome === "win" ? "#2fbf6b" : result.outcome === "loss" ? "#e5484d" : ACCENT[mode] }}>{g.outcome[result.outcome]}</span>
                <span className="text-right text-sm text-white/70">{g.you} <b className="tabular text-white">{result.score}</b> · {result.vs.nick} <b className="tabular text-white">{result.vs.score}</b></span>
              </div>
            )}
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">{g.score}</p>
                <p className="tabular text-6xl font-extrabold leading-none sm:text-7xl">{result.score}</p>
                <p className="mt-2 text-sm text-white/60">{result.rank ? g.rank(result.rank) : null}{result.prev !== null && !result.record ? <>{result.rank ? " · " : ""}{g.best}: {result.prev}</> : null}</p>
              </div>
              <div className="text-center">
                <p className="grade text-7xl sm:text-8xl">{result.grade}</p>
                <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-white/50">{g.grade}</p>
              </div>
            </div>
            {result.record && <p className="mt-4 inline-block rounded-lg px-3 py-1 text-sm font-extrabold text-black" style={{ background: ACCENT[mode] }}>★ {g.record}</p>}
            <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {stats.map(([k, v]) => (
                <div key={k} className="rounded-xl bg-white/[0.05] px-3 py-3">
                  <dt className="text-[0.68rem] font-semibold uppercase tracking-wider text-white/50">{k}</dt>
                  <dd className="tabular mt-1 text-xl font-extrabold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-ember">{error}</p>}
        <div className="mt-5 grid gap-3 sm:flex">
          <button type="button" className="g-btn g-btn-main sm:min-w-44" onClick={start}>{g.again}</button>
          {mode === "battle" && run && <button type="button" className="g-btn g-btn-soft" onClick={challenge}>{copied ? g.copied : g.challenge}</button>}
          <Link href={`/${locale}/play`} className="g-btn g-btn-soft">{g.back}</Link>
        </div>
      </div>
    );
  }

  if (!q) return null;
  const opts = locale === "tr" ? q.opts_tr : q.opts_en;
  const late = !!q.limit && left <= 3;
  const answered = picked !== null || right !== null;
  const opt = (o: string, i: number, extra = "") => {
    const state = right === i ? "choice-right" : picked === i && right !== null ? "choice-wrong" : answered ? "choice-dim" : "";
    return (
      <button key={`${q.n}-${i}`} type="button" disabled={busy || answered} onClick={() => answer(i)} className={`choice rise ${state} ${extra}`} style={{ animationDelay: `${i * 40}ms` }}>
        <span className="choice-key">{"ABCD"[i]}</span><span className="min-w-0">{o}</span>
      </button>
    );
  };

  return (
    <div style={accent} className="mx-auto max-w-2xl pt-6 pb-10">
      <div className="flex items-center justify-between gap-3">
        {back}
        <span lang="en" className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: ACCENT[mode] }}>{info.name}</span>
        <span className="text-right"><span className="text-[0.65rem] font-bold uppercase tracking-wider text-white/50">{g.score} </span><b className="tabular text-xl">{score}</b></span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-white/80">{g.q} <b className="tabular text-white">{q.n + 1}</b><span className="text-white/50">/{q.total}</span></p>
        <div className="flex items-center gap-2">
          {mode === "battle" && streak >= 2 && <span className="g-chip fade-in" style={{ color: ACCENT[mode] }}>{g.streak} ×{streak}</span>}
          {q.limit ? <span className={`g-chip tabular ${late ? "!bg-[#e5484d] !text-white" : ""}`} aria-live="off">⏱ {left}s</span> : null}
        </div>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {Array.from({ length: q.total }, (_, i) => <span key={i} className={`seg ${i < pattern.length ? (pattern[i] ? "seg-ok" : "seg-no") : i === q.n ? "seg-on" : ""}`} />)}
      </div>
      {q.limit ? (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
          <div key={`t${q.n}`} className="timer-bar h-full" style={{ background: late ? "#e5484d" : ACCENT[mode], animationDuration: `${q.limit}s`, animationPlayState: busy || answered ? "paused" : "running" }} />
        </div>
      ) : null}

      <div key={q.n} className={`g-panel g-panel-accent rise mt-4 p-5 sm:p-7 ${fb && !fb.ok ? "shake" : ""}`}>
        {mode === "mystery" ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="g-chip">{g.kinds[(q.kind ?? "char") as keyof typeof g.kinds] ?? q.kind}</span>
              <span className="text-sm text-white/60">{g.worth}: <b className="tabular" style={{ color: ACCENT[mode] }}>{q.worth}</b></span>
            </div>
            <ol className="mt-4 grid gap-2">
              {[0, 1, 2, 3].map((k) => {
                const text = L(q.clues_tr?.[k], q.clues_en?.[k]);
                return text ? (
                  <li key={k} className="fade-in flex gap-3 rounded-xl bg-white/[0.06] px-3.5 py-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-md text-xs font-black text-black" style={{ background: ACCENT[mode] }}>{k + 1}</span>
                    <span className="text-[0.98rem] font-semibold leading-snug">{text}</span>
                  </li>
                ) : (
                  <li key={k} className="flex items-center gap-3 rounded-xl border border-dashed border-white/12 px-3.5 py-3 text-sm text-white/35">
                    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-white/8 text-xs font-black">{k + 1}</span>{g.clue} · ?
                  </li>
                );
              })}
            </ol>
            <button type="button" onClick={clue} disabled={busy || answered || (q.clues ?? 4) >= 4} className="g-btn g-btn-soft mt-3 w-full !min-h-11 text-sm">
              {(q.clues ?? 4) >= 4 ? g.noClue : <>{g.openClue} <span className="text-white/60">(−100)</span></>}
            </button>
            <p className="mt-5 text-sm font-bold text-white/70">{g.guess}</p>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">{opts.map((o, i) => opt(o, i))}</div>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold leading-snug sm:text-2xl">{L(q.tr, q.en)}</h2>
            {mode === "battle" ? (
              <div className="relative mt-6 grid grid-cols-2 gap-3">
                {opts.map((o, i) => opt(o, i, "!min-h-28 flex-col !items-start justify-between text-[0.95rem] sm:!min-h-32 sm:text-base"))}
                <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#0c1018] text-xs font-black italic shadow-[0_0_0_2px_var(--accent)]">VS</span>
              </div>
            ) : (
              <div className="mt-6 grid gap-2.5">{opts.map((o, i) => opt(o, i))}</div>
            )}
          </>
        )}
      </div>

      <div className="mt-4 min-h-12" role="status">
        {fb && (
          <p className={`fade-in rounded-xl px-4 py-3 text-sm font-semibold ${fb.ok ? "bg-[#2fbf6b]/15 text-[#7ee2a8]" : "bg-[#e5484d]/15 text-[#ff9b9b]"}`}>
            {fb.ok ? <>{g.right} <b className="tabular text-white">+{fb.gained}</b></> : <>{fb.timeUp ? g.timeUp : g.wrong}{fb.text && <> · {g.rightWas} <b className="text-white">{fb.text}</b></>}</>}
          </p>
        )}
      </div>
    </div>
  );
}
