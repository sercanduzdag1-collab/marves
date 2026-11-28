"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { mediaUrl } from "@/lib/media";
import type { PredQuestion, PredState, PredStats } from "@/lib/db";
import { Bars } from "./Bars";
import { Countdown } from "./Countdown";

type Mine = { picks: Record<string, string>; score?: number | null; correct?: number | null; rank?: number | null };

/** Prediction mode: one pick per question, changeable until the lock; others' picks show once you've made yours. */
export function Predictions({ locale, questions, state, stats: initial }: { locale: Locale; questions: PredQuestion[]; state: PredState; stats: PredStats }) {
  const d = DICT[locale].predict, units = DICT[locale].units;
  const { player, ready, ask } = usePlayer();
  const router = useRouter();
  const [mine, setMine] = useState<Mine>({ picks: {} });
  const [stats, setStats] = useState(initial);
  const [saving, setSaving] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(state.locked);
  const answers = state.revealed ? state.answers ?? {} : {};

  useEffect(() => {
    if (!player) { setMine({ picks: {} }); return; }
    post<Mine>("/api/predict/mine", player).then(setMine).catch(() => {});
  }, [player]);
  useEffect(() => {
    if (locked) return;
    const left = new Date(state.lock_at).getTime() - Date.now();
    if (left <= 0) { setLocked(true); return; }
    const t = setTimeout(() => setLocked(true), Math.min(left, 2 ** 31 - 1)); return () => clearTimeout(t);
  }, [locked, state.lock_at]);

  async function pick(q: string, option: string) {
    if (locked || saving) return;
    if (!player) { ask(true); return; }
    const before = mine.picks[q];
    if (before === option) return;
    setSaving(q); setError("");
    setMine((m) => ({ ...m, picks: { ...m.picks, [q]: option } }));
    try {
      await post("/api/predict/pick", { ...player, question: q, option });
      setStats((s) => {
        const c = { ...(s.counts[q] ?? {}) };
        if (before) c[before] = Math.max(0, (c[before] ?? 1) - 1);
        c[option] = (c[option] ?? 0) + 1;
        return { players: s.players + (Object.keys(mine.picks).length === 0 ? 1 : 0), counts: { ...s.counts, [q]: c } };
      });
      setFlash(q); setTimeout(() => setFlash((f) => (f === q ? null : f)), 1400);
    } catch (e) {
      setMine((m) => ({ ...m, picks: { ...m.picks, [q]: before } }));
      setError(e instanceof Error && e.message === "locked" ? d.locked : DICT[locale].nick.error);
      if (e instanceof Error && e.message === "locked") setLocked(true);
      // The questions changed since this page was loaded (edited in the panel): load them again.
      if (e instanceof Error && e.message === "invalid") router.refresh();
    } finally { setSaving(null); }
  }

  const done = questions.filter((q) => mine.picks[q.id]).length;
  return (
    <div className="pb-10">
      <header className="rise pt-12 pb-8">
        <p className="eyebrow text-doom">{d.eyebrow}</p>
        <h1 className="display shine mt-4 text-[clamp(3.2rem,11vw,7.5rem)]">{d.title}</h1>
        <p className="redbar mt-5 max-w-xl pl-5 text-soft">{d.lead}</p>
        <p className="mt-2 text-xs text-muted">{d.points}</p>
      </header>

      {/* Status: time left to lock, or the results. */}
      <div className="plate plate-glow mb-8 p-5 sm:p-6">
        {state.revealed ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="display text-3xl text-doom glow">{d.revealed}</p>
            {mine.score != null && <p className="text-lg font-bold">{d.score(mine.score, mine.correct ?? 0)} · <span className="text-gold">{d.rank(mine.rank ?? 0)}</span></p>}
          </div>
        ) : locked ? (
          <p className="text-soft">{d.locked}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-center">
            <p className="eyebrow text-muted">{d.locksIn}</p>
            <Countdown to={state.lock_at} units={units} done={d.locked} size="sm" />
          </div>
        )}
        {ready && !player && !locked && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <p className="text-sm text-soft">{d.needNick}</p>
            <button type="button" className="btn btn-doom" onClick={() => ask(true)}>{DICT[locale].nick.title}</button>
          </div>
        )}
        {player && done > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <p className="text-sm font-semibold">{DICT[locale].card.title}</p>
            <ShareCard locale={locale} />
          </div>
        )}
        {player && !state.revealed && (
          <div className="mt-5 border-t border-line pt-5">
            <div className="flex justify-between text-xs text-muted"><span>{d.progress(done, questions.length)}</span><span>{player.nick}</span></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-doom shadow-[0_0_12px_var(--doom)] transition-[width] duration-500" style={{ width: `${(done / Math.max(1, questions.length)) * 100}%` }} /></div>
          </div>
        )}
      </div>
      {error && <p role="alert" className="mb-6 text-sm text-ember">{error}</p>}

      <ol className="space-y-5">
        {questions.map((q, i) => {
          const my = mine.picks[q.id], right = answers[q.id] ?? null, showBars = !!my || locked;
          return (
            <li key={q.id} className="plate slash rise relative overflow-hidden p-5 sm:p-7" style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}>
              <div className="flex items-start gap-4">
                <span className="display tabular text-3xl text-doom/70">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="pt-1 text-lg font-bold leading-snug sm:text-xl">{locale === "tr" ? q.q_tr : q.q_en}</h2>
                {flash === q.id && <span className="float-up ml-auto shrink-0 pt-1 text-xs font-bold uppercase tracking-widest text-doom">{d.saved}</span>}
              </div>
              {q.image && (
                // eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel; already sized
                <img src={mediaUrl(q.image)} alt="" loading="lazy" className="mt-5 aspect-video w-full rounded-xl border border-line-strong object-cover" />
              )}
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {q.options.map((o) => {
                  const on = my === o.id, isRight = right === o.id, wrongMine = right && on && !isRight;
                  return (
                    <button key={o.id} type="button" disabled={locked || saving === q.id} onClick={() => pick(q.id, o.id)} aria-pressed={on}
                      className={`group flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-semibold transition-all duration-200 disabled:cursor-default ${
                        isRight ? "border-ok bg-ok/15 text-ok" : wrongMine ? "border-doom/60 bg-doom/10 text-doom" : on ? "border-doom bg-doom/10 text-fg shadow-[0_0_30px_-10px_var(--doom)]" : "border-line-strong hover:-translate-y-0.5 hover:border-doom/60 disabled:hover:translate-y-0"}`}>
                      <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${on || isRight ? "border-doom" : "border-line-strong group-hover:border-doom/60"}`}>
                        {(on || isRight) && <span className={`size-2.5 rounded-full ${wrongMine ? "bg-doom" : isRight ? "bg-ok" : "bg-doom"}`} />}
                      </span>
                      <span className="min-w-0">{o[locale]}</span>
                    </button>
                  );
                })}
              </div>
              {showBars && (
                <div className="mt-5 border-t border-line pt-4">
                  <p className="eyebrow mb-3 text-[0.62rem] text-muted">{d.others}</p>
                  {Object.keys(stats.counts[q.id] ?? {}).length ? <Bars options={q.options} counts={stats.counts[q.id] ?? {}} locale={locale} mine={my} right={right} /> : <p className="text-xs text-muted">{d.noVotes}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Makes the player's prediction card on the server: a tall story card for Instagram, or a 16:9 card with a ready
 * post for X. Phones get their share sheet; elsewhere the image is downloaded (and for X the post window opens,
 * since a link alone cannot attach an image there).
 */
function ShareCard({ locale }: { locale: Locale }) {
  const { player } = usePlayer();
  const d = DICT[locale].card;
  const [busy, setBusy] = useState<"story" | "x" | null>(null);
  const [hint, setHint] = useState("");
  async function share(f: "story" | "x") {
    if (!player || busy) return;
    setBusy(f); setHint("");
    // Opened in the click itself, so pop-up blockers allow it; pointed at X once the image is ready.
    const canFiles = typeof navigator.canShare === "function";
    const win = f === "x" && !canFiles ? window.open("about:blank", "_blank") : null;
    try {
      const res = await fetch("/api/predict/card", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...player, l: locale, f }) });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const file = new File([blob], `kehanet-${f === "x" ? "x" : "hikaye"}.png`, { type: "image/png" });
      const url = `${location.origin}/${locale}/predict`;
      const text = d.post;
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: d.title, ...(f === "x" ? { text: `${text} ${url}` } : {}) }); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      if (f === "x") {
        const intent = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        if (win) { win.opener = null; win.location.href = intent; } else window.open(intent, "_blank", "noopener");
        setHint(d.xHint);
      }
      else setHint(d.storyHint);
    } catch { win?.close(); /* closed or failed */ } finally { setBusy(null); }
  }
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-comic !px-4 !py-3" onClick={() => share("story")} disabled={!!busy}>{busy === "story" ? d.making : d.story}</button>
        <button type="button" className="btn btn-paper !px-4 !py-3" onClick={() => share("x")} disabled={!!busy}>{busy === "x" ? d.making : d.x}</button>
      </div>
      {hint && <p className="max-w-xs text-right text-xs text-soft">{hint}</p>}
    </div>
  );
}
