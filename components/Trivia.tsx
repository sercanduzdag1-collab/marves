"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { mediaUrl } from "@/lib/media";
import Link from "next/link";


/**
 * Endless mode, played against the server: it chooses each question, shuffles its options, keeps the answer,
 * times the reply and keeps the score. 15 seconds a question, one miss ends the run, one 50:50 per run.
 */
const TIME = 15;
type Q = { n: number; diff: 1 | 2 | 3; tr: string; en: string; opts_tr: string[]; opts_en: string[]; img?: string | null; cat?: string | null; combo?: number };
type Answer = { correct: boolean; gained: number; score: number; right: number; next: Q | null; done: boolean; rank: number | null; combo?: number };
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch {} };

export function Trivia({ locale }: { locale: Locale }) {
  const D = DICT[locale], d = D.play;
  const { player, ready, ask } = usePlayer();
  const [phase, setPhase] = useState<"intro" | "loading" | "play" | "end">("intro");
  const [run, setRun] = useState<string | null>(null);
  const [q, setQ] = useState<Q | null>(null);
  const [left, setLeft] = useState(TIME);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [gain, setGain] = useState<{ v: number; k: number } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState<number | null>(null);
  const [removed, setRemoved] = useState<number[]>([]);
  const [fiftyUsed, setFiftyUsed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [end, setEnd] = useState<{ timeUp: boolean; rank: number | null; all: boolean; rightText: string | null} | null>(null);
  const [error, setError] = useState("");
  const timer = useRef(0);

  // The result opens at the top, so the cover is seen whole.
  useEffect(() => { if (phase === "end" || phase === "play") window.scrollTo({ top: 0 }); }, [phase]);

  const start = useCallback(async () => {
    if (!player) { ask(true); return; }
    setPhase("loading"); setError("");
    try {
      const r = await post<{ run: string; q: Q; best: number | null }>("/api/trivia/start", player);
      setRun(r.run); setQ(r.q); setBest(r.best); setScore(0); setGain(null); setPicked(null); setRight(null); setRemoved([]); setFiftyUsed(false); setEnd(null); setLeft(TIME); setBusy(false);
      setPhase("play");
    } catch (e) {
      setError(e instanceof Error && e.message === "busy" ? d.busy : e instanceof Error && e.message === "taken" ? D.nick.taken : D.nick.error);
      setPhase("intro");
    }
  }, [player, ask, d.busy, D.nick]);

  const answer = useCallback(async (choice: number | null) => {
    if (!run || !q || busy || phase !== "play") return;
    setBusy(true); setPicked(choice); window.clearInterval(timer.current);
    try {
      const r = await post<Answer>("/api/trivia/answer", { run, n: q.n, choice });
      setRight(r.right);
      if (r.correct) {
        buzz(12); setScore(r.score); setGain({ v: r.gained, k: q.n });
        await new Promise((res) => setTimeout(res, 420));
        if (r.done) { setEnd({ timeUp: false, rank: r.rank, all: true, rightText: null }); setPhase("end") }
        else { setQ(r.next); setPicked(null); setRight(null); setRemoved([]); setLeft(TIME); }
      } else {
        buzz([70, 50, 70]);
        const opts = locale === "tr" ? q.opts_tr : q.opts_en;
        await new Promise((res) => setTimeout(res, 1300));
        setEnd({ timeUp: choice === null, rank: r.rank, all: false, rightText: opts[r.right] ?? null }); setPhase("end");
      }
    } catch {
      setError(d.lost); setEnd({ timeUp: false, rank: null, all: false, rightText: null }); setPhase("end");
    } finally { setBusy(false); }
  }, [run, q, busy, phase, locale, d.lost]);

  const fifty = useCallback(async () => {
    if (!run || !q || fiftyUsed || busy) return;
    setFiftyUsed(true);
    try { setRemoved(await post<number[]>("/api/trivia/fifty", { run, n: q.n })); } catch {}
  }, [run, q, fiftyUsed, busy]);

  // The clock: runs while a question waits for an answer.
  useEffect(() => {
    if (phase !== "play" || busy) return;
    timer.current = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => window.clearInterval(timer.current);
  }, [phase, q, busy]);
  useEffect(() => { if (phase === "play" && !busy && left === 0) answer(null); }, [left, phase, busy, answer]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, dialog")) return;
      if (phase === "play" && /^[1-4]$/.test(e.key) && !removed.includes(Number(e.key) - 1)) answer(Number(e.key) - 1);
      else if ((phase === "end" || phase === "intro") && e.key === "Enter" && player) { e.preventDefault(); start(); }
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [phase, removed, answer, start, player]);

  if (phase === "intro" || phase === "loading") return (
    <div className="mx-auto max-w-2xl pt-6 pb-10 text-center">
      <div className="text-left"><Link href={`/${locale}/play`} className="text-sm font-semibold text-white/60 hover:text-white">‹ {D.game.back}</Link></div>
      <p className="eyebrow mt-6 text-cyan">{d.eyebrow}</p>
      <h1 className="display ink mt-4 text-white text-[clamp(3rem,10vw,6.5rem)]">{d.title}</h1>
      <ul className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
        {d.rules.map(([a, b], k) => <li key={a} className={`panel px-2 py-4 ${["tone-gold", "tone-red", "tone-cyan"][k]}`}><span className="display block text-2xl sm:text-3xl">{a}</span><span className="mt-1 block text-xs font-semibold opacity-75">{b}</span></li>)}
      </ul>
      <div className="mt-8 flex flex-col items-center gap-3">
        {ready && player && <p className="text-xs text-muted">{D.nick.signedAs}: <button type="button" className="font-semibold text-fg underline-offset-4 hover:underline" onClick={() => ask(true)}>{player.nick}</button></p>}
        <button type="button" className="btn btn-doom min-w-48" disabled={!ready || phase === "loading"} onClick={start}>{phase === "loading" ? "…" : player ? d.start : D.nick.title}</button>
        {error && <p role="alert" className="text-sm text-ember">{error}</p>}
      </div>
    </div>
  );

  if (phase === "end" && end) return (
    <div className="mx-auto max-w-2xl pt-12 pb-10 text-center">
      {(() => {
        const record = best !== null ? score > best : score > 0;
        const answered = q ? q.n + (end.all ? 1 : 0) : 0;
        return (
          <div className={`cover mx-auto max-w-md px-6 pb-8 pt-6 ${record || end.all ? "cover-win" : ""}`}>
            <div className="flex items-center justify-between text-[0.62rem] font-extrabold uppercase tracking-[0.22em]">
              <span className="bg-black px-2 py-1 text-gold">{DICT[locale].brand}</span>
              <span className="opacity-80">#{String(answered).padStart(3, "0")}</span>
            </div>
            <p className="display ink mt-5 text-4xl text-white">{end.all ? d.allDone : d.over}</p>
            <p className="display tabular mt-2 text-[clamp(5.5rem,24vw,9rem)] leading-none text-white [-webkit-text-stroke:0.04em_#000] [paint-order:stroke_fill] [text-shadow:0.05em_0.07em_0_#000]">{score}</p>
            <p className="mt-3 text-sm font-bold">{d.answered(answered)}{end.rank ? <> · {d.rank(end.rank)}</> : null}</p>
            {record && <p className="stamp mt-4 bg-black text-lg text-gold">★ {d.record}</p>}
          </div>
        );
      })()}
      {(() => {
        const n = q ? q.n + (end.all ? 1 : 0) : 0;
        const stats: [string, string][] = [[D.game.correct, String(n)], [D.game.streak, String(n)], [D.extra.combo, `×${(1 + Math.min(Math.floor(n / 5), 4) * 0.25).toLocaleString(locale)}`]];
        return (
          <dl className="mx-auto mt-8 grid max-w-md grid-cols-3 gap-2">
            {stats.map(([k, v]) => <div key={k} className="rounded-xl bg-white/[0.05] px-2 py-3"><dt className="text-[0.65rem] font-semibold uppercase tracking-wider text-white/50">{k}</dt><dd className="tabular mt-1 text-xl font-extrabold">{v}</dd></div>)}
          </dl>
        );
      })()}
      {!end.all && (end.rightText || end.timeUp) && (
        <p className="plate mx-auto mt-8 max-w-md px-5 py-4 text-sm text-soft">{end.timeUp ? d.timeUp : d.wrong} {end.rightText && <>{d.rightWas} <span className="font-bold text-ok">{end.rightText}</span></>}</p>
      )}
      {error && <p role="alert" className="mt-4 text-sm text-ember">{error}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-doom" onClick={start}>{d.again}</button>
        <Link href={`/${locale}/play`} className="btn btn-ghost">{D.game.back}</Link>
        {score > 0 && run && <ShareButton run={run} locale={locale} score={score} answered={q ? q.n + (end.all ? 1 : 0) : 0} />}
      </div>
    </div>
  );

  if (!q) return null;
  const opts = locale === "tr" ? q.opts_tr : q.opts_en;
  const late = left <= 5;
  return (
    <div className="mx-auto max-w-2xl pt-6 pb-10">
      <div className="mb-3 flex items-center justify-between text-sm">
        <Link href={`/${locale}/play`} className="font-semibold text-white/60 hover:text-white">‹ {D.game.back}</Link>
        <span lang="en" className="text-xs font-bold uppercase tracking-[0.18em] text-cyan">{D.game.modes.survival.name}</span>
      </div>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted">{D.game.streak}</p>
          <p className="display tabular text-4xl">{q.n}</p>
          <p className="mt-1 text-[0.65rem] font-semibold uppercase tracking-wider text-white/45">{d.question} {q.n + 1}</p>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          {q.combo && q.combo > 1 && <span key={q.combo} className="pop tone-violet px-3 py-1 text-xs font-black italic uppercase tracking-wider [clip-path:polygon(8px_0,100%_0,calc(100%-8px)_100%,0_100%)]">{D.extra.combo} ×{q.combo.toLocaleString(locale)}</span>}
        </div>
        <div className="relative text-right">
          <p className="eyebrow text-muted">{d.score}</p>
          <p className="display tabular text-4xl">{score}</p>
          {gain && <span key={gain.k} className="float-up absolute -top-3 right-0 text-sm font-bold text-ok">+{gain.v}</span>}
        </div>
      </div>

      <div key={q.n} style={{ "--accent": late ? "#e5484d" : "#3d8bff" } as React.CSSProperties} className={`g-panel g-panel-accent rise relative overflow-hidden p-5 sm:p-7 ${picked !== null && right !== null && picked !== right ? "shake" : ""}`}>
        <div className="absolute inset-x-0 top-0 h-1 bg-white/5">
          <div key={`${q.n}-bar`} className={`timer-bar h-full ${late ? "bg-[#e5484d]" : "bg-[#3d8bff]"}`} style={{ animationDuration: `${TIME}s`, animationPlayState: busy ? "paused" : "running" }} />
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
            const gone = removed.includes(i), isRight = right === i, isPicked = picked === i;
            const state = isRight ? "opt-right" : isPicked && right !== null ? "opt-wrong" : isPicked ? "opt-picked" : "";
            return (
              <button key={`${q.n}-${i}`} type="button" disabled={gone || busy} onClick={() => answer(i)}
                className={`opt rise ${state} ${gone ? "opt-gone" : ""}`} style={{ animationDelay: `${i * 45}ms` }}>
                <span className="opt-key">{"ABCD"[i]}</span>
                <span className="min-w-0">{o}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between text-xs text-muted">
        <span>{player?.nick}{best !== null && <> · {d.best}: <span className="tabular text-soft">{best}</span></>}</span>
        <button type="button" onClick={fifty} disabled={fiftyUsed || busy} className="btn btn-ghost !px-4 !py-2 !text-[0.7rem]">{d.fifty}</button>
      </div>
    </div>
  );
}

/** The result as a story-sized image: shared straight to an app where the phone allows it, downloaded otherwise. */
function ShareButton({ run, locale, score, answered }: { run: string; locale: Locale; score: number; answered: number }) {
  const d = DICT[locale];
  const url = `/api/card?run=${run}&l=${locale}`;
  const [busy, setBusy] = useState(false);
  async function share() {
    setBusy(true);
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `marves-${score}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: d.share.title, text: d.share.text(score, answered) }); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch { /* the person closed the share sheet */ } finally { setBusy(false); }
  }
  return <button type="button" className="btn btn-ghost" onClick={share} disabled={busy}>{busy ? "…" : d.play.share}</button>;
}

