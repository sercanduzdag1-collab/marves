"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { mediaUrl } from "@/lib/media";
import { catLabel } from "@/lib/categories";
import { Burst } from "./Burst";

const POWS = ["POW!", "BAM!", "ZAP!", "WHAM!", "BOOM!"];

/**
 * Endless mode, played against the server: it chooses each question, shuffles its options, keeps the answer,
 * times the reply and keeps the score. 15 seconds a question, one miss ends the run, one 50:50 per run.
 */
const TIME = 15;
type Q = { n: number; diff: 1 | 2 | 3; tr: string; en: string; opts_tr: string[]; opts_en: string[]; img?: string | null; cat?: string | null; combo?: number };
type Answer = { correct: boolean; gained: number; score: number; right: number; next: Q | null; done: boolean; rank: number | null; combo?: number; fact_tr?: string | null; fact_en?: string | null };
type Top = { nickname: string; score: number; answered: number }[];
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
  const [end, setEnd] = useState<{ timeUp: boolean; rank: number | null; all: boolean; rightText: string | null; fact?: string | null } | null>(null);
  const [top, setTop] = useState<Top>([]);
  const [error, setError] = useState("");
  const timer = useRef(0);

  const loadTop = useCallback(() => { fetch("/api/trivia/top").then((r) => (r.ok ? r.json() : [])).then((t) => setTop(Array.isArray(t) ? t : [])).catch(() => {}); }, []);
  useEffect(() => { loadTop(); }, [loadTop]);
  // The result opens at the top, so the cover is seen whole.
  useEffect(() => { if (phase === "end") window.scrollTo({ top: 0 }); }, [phase]);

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
        if (r.done) { setEnd({ timeUp: false, rank: r.rank, all: true, rightText: null }); setPhase("end"); loadTop(); }
        else { setQ(r.next); setPicked(null); setRight(null); setRemoved([]); setLeft(TIME); }
      } else {
        buzz([70, 50, 70]);
        const opts = locale === "tr" ? q.opts_tr : q.opts_en;
        await new Promise((res) => setTimeout(res, 1300));
        setEnd({ timeUp: choice === null, rank: r.rank, all: false, rightText: opts[r.right] ?? null, fact: locale === "tr" ? r.fact_tr : r.fact_en }); setPhase("end"); loadTop();
      }
    } catch {
      setError(d.lost); setEnd({ timeUp: false, rank: null, all: false, rightText: null }); setPhase("end");
    } finally { setBusy(false); }
  }, [run, q, busy, phase, locale, d.lost, loadTop]);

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

  const board = (
    <div className="plate mt-10 p-5 text-left sm:p-6">
      <p className="eyebrow mb-4 text-muted">{D.board.title}</p>
      {top.length === 0 ? <p className="text-sm text-muted">{D.board.empty}</p> : (
        <ol className="divide-y divide-line">
          {top.slice(0, 10).map((r, i) => {
            const me = player && r.nickname.toLocaleLowerCase(locale) === player.nick.toLocaleLowerCase(locale);
            return (
              <li key={r.nickname} className={`flex items-center gap-3 py-2.5 text-sm ${me ? "text-doom" : ""}`}>
                <span className={`display tabular w-7 text-xl ${i < 3 ? "text-gold" : "text-muted"}`}>{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{r.nickname}</span>
                <span className="tabular text-xs text-muted">{r.answered} {D.board.answers}</span>
                <span className="tabular w-16 text-right font-bold">{r.score}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );

  if (phase === "intro" || phase === "loading") return (
    <div className="mx-auto max-w-2xl pt-12 pb-10 text-center">
      <p className="eyebrow text-doom">{d.eyebrow}</p>
      <h1 className="display ink mt-4 text-white text-[clamp(3rem,10vw,6.5rem)]">{d.title}</h1>
      <ul className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
        {d.rules.map(([a, b], k) => <li key={a} className={`panel px-2 py-4 ${["tone-gold", "tone-red", "tone-cyan"][k]}`}><span className="display block text-2xl sm:text-3xl">{a}</span><span className="mt-1 block text-xs font-semibold opacity-75">{b}</span></li>)}
      </ul>
      <div className="mt-8 flex flex-col items-center gap-3">
        {ready && player && <p className="text-xs text-muted">{D.nick.signedAs}: <button type="button" className="font-semibold text-fg underline-offset-4 hover:underline" onClick={() => ask(true)}>{player.nick}</button></p>}
        <button type="button" className="btn btn-doom min-w-48" disabled={!ready || phase === "loading"} onClick={start}>{phase === "loading" ? "…" : player ? d.start : D.nick.title}</button>
        {error && <p role="alert" className="text-sm text-ember">{error}</p>}
      </div>
      {board}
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
      {!end.all && (end.rightText || end.timeUp) && (
        <p className="plate mx-auto mt-8 max-w-md px-5 py-4 text-sm text-soft">{end.timeUp ? d.timeUp : d.wrong} {end.rightText && <>{d.rightWas} <span className="font-bold text-ok">{end.rightText}</span></>}</p>
      )}
      <div className="mx-auto max-w-md"><Fact text={end.fact} label={D.extra.fact} /></div>
      {error && <p role="alert" className="mt-4 text-sm text-ember">{error}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-doom" onClick={start}>{d.again}</button>
        {score > 0 && run && <ShareButton run={run} locale={locale} score={score} answered={q ? q.n + (end.all ? 1 : 0) : 0} />}
      </div>
      {board}
    </div>
  );

  if (!q) return null;
  const opts = locale === "tr" ? q.opts_tr : q.opts_en;
  const late = left <= 5;
  return (
    <div className="mx-auto max-w-2xl pt-8 pb-10">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted">{d.question}</p>
          <p className="display tabular text-4xl">{String(q.n + 1).padStart(2, "0")}</p>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <Chips q={q} locale={locale} labels={d.diff} />
          {q.combo && q.combo > 1 && <span key={q.combo} className="pop tone-violet px-3 py-1 text-xs font-black italic uppercase tracking-wider [clip-path:polygon(8px_0,100%_0,calc(100%-8px)_100%,0_100%)]">{D.extra.combo} ×{q.combo.toLocaleString(locale)}</span>}
        </div>
        <div className="relative text-right">
          <p className="eyebrow text-muted">{d.score}</p>
          <p className="display tabular text-4xl">{score}</p>
          {gain && <span key={gain.k} className="float-up absolute -top-3 right-0 text-sm font-bold text-ok">+{gain.v}</span>}
          {gain && <div key={`pow-${gain.k}`} className="pointer-events-none absolute -left-28 -top-6 z-20 animate-[pop_.5s_cubic-bezier(.2,.9,.3,1.3)_both,intro-out_.3s_ease_.9s_forwards]"><Burst text={POWS[gain.k % POWS.length]} className="size-28 -rotate-12" /></div>}
        </div>
      </div>

      {(q.combo ?? 1) < 2 && (
        <div className="mb-3 flex items-center gap-2" aria-hidden>
          <span className="text-[0.6rem] font-extrabold uppercase tracking-[0.18em] text-muted">{d.nextCombo}</span>
          <span className="flex flex-1 gap-1">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 -skew-x-[20deg] transition-colors ${i < q.n % 5 ? "bg-gold" : "bg-white/10"}`} />)}</span>
          <span className="text-[0.65rem] font-black italic text-gold">×{(Math.min(4, Math.floor(q.n / 5) + 1) * 0.25 + 1).toLocaleString(locale)}</span>
        </div>
      )}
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
      const file = new File([blob], `kehanet-${score}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: d.share.title, text: d.share.text(score, answered) }); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch { /* the person closed the share sheet */ } finally { setBusy(false); }
  }
  return <button type="button" className="btn btn-ghost" onClick={share} disabled={busy}>{busy ? "…" : d.play.share}</button>;
}

function Chips({ q, locale, labels }: { q: { diff: 1 | 2 | 3; cat?: string | null }; locale: Locale; labels: string[] }) {
  const cat = catLabel(q.cat, locale);
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {cat && <span className="bg-white/10 px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-soft [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">{cat}</span>}
      <span className={`px-2.5 py-1 text-[0.62rem] font-extrabold uppercase tracking-[0.18em] [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)] ${q.diff === 3 ? "bg-doom text-white" : q.diff === 2 ? "bg-gold text-black" : "bg-ok text-black"}`}>{labels[q.diff - 1]}</span>
    </div>
  );
}

/** The fact that comes with a question, after it is answered. */
export function Fact({ text, label }: { text: string | null | undefined; label: string }) {
  if (!text) return null;
  return (
    <div className="plate pop mt-5 flex gap-3 p-4 text-left">
      <span className="hex grid size-9 shrink-0 place-items-center bg-gold text-lg font-black text-black">!</span>
      <div><p className="eyebrow text-[0.62rem] text-gold">{label}</p><p className="mt-1 text-sm leading-relaxed text-fg">{text}</p></div>
    </div>
  );
}
