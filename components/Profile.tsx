"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";

/** The player's own card: bests, streak, the last two weeks, predictions, and the recovery code. */
type P = {
  nickname: string; since: string; trivia_best: number | null; trivia_answered: number | null; trivia_rank: number | null; trivia_players: number;
  daily_streak: number; daily_days: number; daily_perfect: number; daily_recent: { day: string; correct: number | null }[]; picks: number; pred_total: number;
};

export function Profile({ locale }: { locale: Locale }) {
  const D = DICT[locale], d = D.profile;
  const { player, ready, ask, signOut } = usePlayer();
  const [p, setP] = useState<P | null>(null);
  const [failed, setFailed] = useState(false);
  const [showCode, setShowCode] = useState(false);
  useEffect(() => {
    if (!player) return;
    post<P | null>("/api/profile", player).then((x) => (x ? setP(x) : setFailed(true))).catch(() => setFailed(true));
  }, [player]);

  if (!ready) return null;
  if (!player) return (
    <div className="mx-auto max-w-md pt-16 text-center">
      <h1 className="display ink text-5xl text-white">{d.title}</h1>
      <p className="mt-4 text-soft">{d.noPlayer}</p>
      <button type="button" className="btn btn-gold mt-8" onClick={() => ask(true)}>{D.nick.title}</button>
    </div>
  );

  const stat = (label: string, value: string | number, sub?: string, tone = "t-gold") => (
    <div className="plate p-4 sm:p-5">
      <p className="eyebrow text-[0.62rem] text-soft">{label}</p>
      <p className={`display mt-2 text-4xl sm:text-5xl ${tone}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
  const fmt = (iso: string) => new Date(iso).toLocaleDateString(locale === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long" });
  return (
    <div className="mx-auto max-w-3xl pt-8 pb-10 sm:pt-12">
      {/* Header: the card itself. */}
      <div className="plate tone-violet streaks relative overflow-hidden p-6 sm:p-8">
        <p className="eyebrow relative text-[0.65rem] opacity-80">{d.title}</p>
        <p className="display ink relative mt-2 text-[clamp(2.8rem,10vw,4.5rem)] text-white">{player.nick}</p>
        {p && <p className="relative mt-1 text-sm opacity-80">{d.since(fmt(p.since))}</p>}
        <div className="relative mt-5 flex flex-wrap gap-2">
          {p && p.daily_streak > 0 && <span className="tone-gold px-3 py-1 text-xs font-extrabold uppercase [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">🔥 {D.daily.streak(p.daily_streak)}</span>}
          {p?.trivia_rank && <span className="bg-black/35 px-3 py-1 text-xs font-bold [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">🏆 {d.rank(p.trivia_rank, p.trivia_players)}</span>}
        </div>
      </div>

      {failed && <p className="plate mt-6 p-5 text-sm text-soft">{d.soon}</p>}
      {p && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stat(d.best, p.trivia_best ?? "—", p.trivia_answered ? D.play.answered(p.trivia_answered) : d.none)}
            {stat(d.streak, p.daily_streak, undefined, "t-cyan")}
            {stat(d.days, p.daily_days, undefined, "t-cyan")}
            {stat(d.perfect, p.daily_perfect)}
            {stat(d.picks, `${p.picks}/${p.pred_total}`, undefined, "t-pink")}
          </div>
          <div className="plate mt-6 p-5">
            <p className="eyebrow text-[0.62rem] text-soft">{d.last}</p>
            <div className="mt-4 grid grid-cols-7 gap-2 sm:grid-cols-14">
              {p.daily_recent.map((x) => (
                <div key={x.day} title={`${x.day}: ${x.correct ?? "—"}/5`} className="flex flex-col items-center gap-1">
                  <span className={`hex grid size-9 place-items-center text-xs font-black ${x.correct == null ? "bg-white/10 text-muted" : x.correct === 5 ? "tone-gold" : x.correct >= 3 ? "tone-cyan" : "tone-red"}`}>{x.correct ?? ""}</span>
                  <span className="text-[0.6rem] text-muted">{new Date(x.day).getDate()}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="plate mt-6 space-y-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow text-[0.62rem] text-soft">{d.code}</p>
          <button type="button" className="text-xs font-bold text-gold" onClick={() => setShowCode(!showCode)}>{showCode ? d.hide : d.show}</button>
        </div>
        <code className={`block break-all rounded bg-black/40 px-3 py-2 font-mono text-sm ${showCode ? "text-fg" : "select-none text-transparent [text-shadow:0_0_8px_rgba(255,255,255,.6)]"}`}>{player.key}</code>
        <p className="text-xs text-muted">{d.codeHint}</p>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <Link href={`/${locale}`} className="btn btn-gold">{d.play} ▸</Link>
        <button type="button" className="text-xs text-muted hover:text-doom" onClick={() => { if (confirm(D.nick.signOutWarn)) signOut(); }}>{d.signOut}</button>
      </div>
    </div>
  );
}
