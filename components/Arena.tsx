"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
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
  stat?: Stat | "overall"; a?: Card; b?: Card;
};
type Card = { name_tr: string; name_en: string; title_tr: string; title_en: string; img: string | null; traits_tr: string[]; traits_en: string[] };
type Stat = "power" | "speed" | "durability" | "intellect" | "combat" | "energy";
const STATS: Stat[] = ["power", "speed", "durability", "intellect", "combat", "energy"];
type Reveal = { stat: Stat | "overall"; a: Record<Stat, number> & { tier?: number }; b: Record<Stat, number> & { tier?: number } };
type Result = {
  score: number; correct: number; total: number; accuracy: number; streak: number; secs: number; max: number; grade: string;
  prev: number | null; record: boolean; rank: number | null; vs: { nick: string; score: number; correct: number } | null; outcome: "win" | "loss" | "draw" | null;
};
type Answer = { correct: boolean; gained: number; right: number; score: number; streak: number; done: boolean; next?: Q; result?: Result; reveal?: Reveal | null };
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
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [pending, setPending] = useState<Answer | null>(null);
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
      setResult(null); setBusy(false); setCopied(false); setReveal(null); setPending(null); setPhase("play");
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
      // Battle: both rating cards stay open until the player moves on.
      if (mode === "battle" && r.reveal) { setReveal(r.reveal); setPending(r); return; }
      await new Promise((res) => setTimeout(res, r.correct ? 900 : mode === "mystery" ? 2000 : 1600));
      advance(r);
    } catch {
      setError(g.lost); setPhase("intro");
    } finally { setBusy(false); }
  }, [run, q, busy, phase, locale, mode, g.lost]);

  function advance(r: Answer) {
    setReveal(null); setPending(null);
    if (r.done && r.result) { setResult(r.result); setPhase("end"); setVs(null); }
    else if (r.next) { setQ(r.next); setLeft(r.next.limit ?? 0); setPicked(null); setRight(null); setFb(null); window.scrollTo({ top: 0 }); }
  }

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
      if (phase === "play" && pending && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); advance(pending); return; }
      if (phase === "play" && q && /^[1-4]$/.test(e.key) && Number(e.key) <= q.opts_tr.length) answer(Number(e.key) - 1);
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [phase, q, answer, pending]);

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
          {mode === "battle" && <p className="mt-3 text-xs leading-relaxed text-white/50">{g.battleNote}</p>}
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
    <div style={accent} className={`mx-auto max-w-2xl pt-6 pb-10 ${mode === "battle" ? "lg:max-w-3xl" : ""}`}>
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
          mode === "battle" && q.a && q.b ? (
          <>
            <p className="text-center text-[0.7rem] font-bold uppercase tracking-[0.2em] text-white/50">{q.stat === "overall" ? g.total : g.stats[q.stat as Stat]}</p>
            <h2 className="mt-1 text-center text-xl font-extrabold leading-snug sm:text-2xl">{g.duel[q.stat ?? "overall"]}</h2>
            <div className="relative mt-5 grid grid-cols-2 gap-3 sm:gap-4">
              {[q.a, q.b].map((c, i) => (
                <FighterCard key={`${q.n}-${i}`} c={c} i={i} locale={locale} disabled={busy || answered} onPick={() => answer(i)}
                  state={right === i ? "right" : picked === i && right !== null ? "wrong" : answered ? "dim" : ""} pickLabel={picked === i ? g.pick : null} />
              ))}
              <span className="pointer-events-none absolute left-1/2 top-[34%] grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#0c1018] text-sm font-black italic shadow-[0_0_0_2px_var(--accent),0_6px_20px_rgb(0_0_0/.6)]">VS</span>
            </div>
            {reveal && <StatCompare r={reveal} names={[L(q.a.name_tr, q.a.name_en), L(q.b.name_tr, q.b.name_en)]} labels={g.stats} total={g.total} />}
          </>
          ) : (
          <>
            <h2 className="text-xl font-bold leading-snug sm:text-2xl">{L(q.tr, q.en)}</h2>
            <div className="mt-6 grid gap-2.5">{opts.map((o, i) => opt(o, i))}</div>
          </>
          )
        )}
      </div>

      <div className="mt-4 min-h-12" role="status">
        {fb && (
          <p className={`fade-in rounded-xl px-4 py-3 text-sm font-semibold ${fb.ok ? "bg-[#2fbf6b]/15 text-[#7ee2a8]" : "bg-[#e5484d]/15 text-[#ff9b9b]"}`}>
            {fb.ok ? <>{g.right} <b className="tabular text-white">+{fb.gained}</b></> : <>{fb.timeUp ? g.timeUp : g.wrong}{fb.text && <> · {g.rightWas} <b className="text-white">{fb.text}</b></>}</>}
          </p>
        )}
        {pending && (
          <button type="button" autoFocus onClick={() => advance(pending)} className="g-btn g-btn-main fade-in mt-3 w-full">
            {pending.done ? D.extra.result : g.nextDuel} →
          </button>
        )}
      </div>
    </div>
  );
}

/** One side of a duel: photo (or initials until a photo is added in the panel), name, title and strengths. */
function FighterCard({ c, i, locale, state, disabled, onPick, pickLabel }: {
  c: Card; i: number; locale: Locale; state: "" | "right" | "wrong" | "dim"; disabled: boolean; onPick: () => void; pickLabel: string | null;
}) {
  const name = locale === "tr" ? c.name_tr : c.name_en, title = locale === "tr" ? c.title_tr : c.title_en;
  const traits = locale === "tr" ? c.traits_tr : c.traits_en;
  const ring = state === "right" ? "ring-[3px] ring-[#2fbf6b]" : state === "wrong" ? "ring-[3px] ring-[#e5484d]" : "ring-1 ring-white/10 hover:ring-[var(--accent)]";
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <button type="button" onClick={onPick} disabled={disabled} aria-label={name}
      className={`rise group relative flex flex-col overflow-hidden rounded-2xl bg-[#121826] text-left transition-[opacity,box-shadow,transform] enabled:active:scale-[0.98] ${ring} ${state === "dim" ? "opacity-45" : ""}`}
      style={{ animationDelay: `${i * 60}ms` }}>
      <span className="relative block aspect-[3/4] w-full overflow-hidden bg-[radial-gradient(circle_at_50%_30%,color-mix(in_srgb,var(--accent)_35%,#1a2234),#0c1018_75%)]">
        {c.img
          // eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel, served from storage
          ? <img src={mediaUrl(c.img)} alt="" decoding="async" className="size-full object-cover transition-transform duration-500 group-enabled:group-hover:scale-[1.03]" style={{ objectPosition: "50% 20%" }} />
          : <span className="grid size-full place-items-center text-5xl font-black tracking-tight text-white/25 sm:text-6xl" aria-hidden>{initials}</span>}
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgb(12_16_24/.95))]" />
        {state === "right" && <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-[#2fbf6b] text-lg font-black text-black">✓</span>}
        {state === "wrong" && <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-[#e5484d] text-lg font-black text-white">✗</span>}
        {pickLabel && <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[0.65rem] font-bold text-white">{pickLabel}</span>}
        <span className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
          <span className="block text-base font-extrabold leading-tight text-white sm:text-lg">{name}</span>
          {title && <span className="mt-0.5 block text-[0.72rem] leading-tight text-white/65">{title}</span>}
        </span>
      </span>
      {traits.length > 0 && (
        <ul className="space-y-1 p-2.5 pt-2 sm:p-3 sm:pt-2">
          {traits.slice(0, 3).map((t) => (
            <li key={t} className="flex gap-1.5 text-[0.72rem] leading-snug text-white/75 sm:text-[0.8rem]">
              <span className="mt-[0.4em] size-1.5 shrink-0 rounded-full" style={{ background: "var(--accent)" }} />{t}
            </li>
          ))}
        </ul>
      )}
    </button>
  );
}

/** After the answer: both characters' six ratings side by side, the one asked about lit up. */
function StatCompare({ r, names, labels, total }: { r: Reveal; names: [string, string]; labels: Record<Stat, string>; total: string }) {
  const rows: [string, number, number, boolean, number][] = STATS.map((k) => [labels[k], r.a[k] ?? 0, r.b[k] ?? 0, r.stat === k, 100]);
  if (r.a.tier != null && r.b.tier != null) rows.push([total, r.a.tier, r.b.tier, r.stat === "overall", 100]);
  return (
    <div className="fade-in mt-5 rounded-2xl bg-black/25 p-3 sm:p-4">
      <div className="mb-2 flex justify-between gap-2 text-xs font-bold text-white/70"><span className="truncate">{names[0]}</span><span className="truncate text-right">{names[1]}</span></div>
      <ul className="space-y-1.5">
        {rows.map(([label, a, b, on, max], i) => (
          <li key={label} className={`${i === STATS.length ? "mt-2 border-t border-white/10 pt-2" : ""} grid grid-cols-[2rem_1fr_auto_1fr_2rem] items-center gap-2 rounded-lg px-1.5 py-1 text-xs ${on ? "bg-[color-mix(in_srgb,var(--accent)_18%,transparent)]" : ""}`}>
            <b className={`tabular text-right ${a > b ? "text-white" : "text-white/55"}`}>{a}</b>
            <span className="flex h-2 justify-end overflow-hidden rounded-full bg-white/8"><span className="h-full rounded-full" style={{ width: `${(a / max) * 100}%`, background: a >= b ? "var(--accent)" : "rgb(255 255 255 / .3)" }} /></span>
            <span className={`w-20 text-center text-[0.68rem] font-semibold sm:w-24 ${on ? "text-white" : "text-white/55"}`}>{label}</span>
            <span className="flex h-2 overflow-hidden rounded-full bg-white/8"><span className="h-full rounded-full" style={{ width: `${(b / max) * 100}%`, background: b >= a ? "var(--accent)" : "rgb(255 255 255 / .3)" }} /></span>
            <b className={`tabular ${b > a ? "text-white" : "text-white/55"}`}>{b}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
