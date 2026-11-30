"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { BADGES, TIERS, badgeText, tierName, tierOf, xpOf } from "@/lib/progress";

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
      {/* Header: the card itself, holographic like a rare card, with the player's rank. */}
      {(() => {
        const t = p ? tierOf(xpOf(p)) : null;
        return (
          <div className="plate tone-violet streaks foil holo relative overflow-hidden p-6 sm:p-8">
            <div className="relative flex items-start justify-between gap-3">
              <p className="eyebrow text-[0.65rem] opacity-80">{d.title}</p>
              {t && <span className={`hex grid size-16 shrink-0 place-items-center text-center text-[0.6rem] font-black uppercase leading-tight ${t.tier.tone}`}>{tierName(t.tier, locale)}</span>}
            </div>
            <p className="display ink relative -mt-4 text-[clamp(2.8rem,10vw,4.5rem)] text-white">{player.nick}</p>
            {p && <p className="relative mt-1 text-sm opacity-80">{d.since(fmt(p.since))}</p>}
            <div className="relative mt-5 flex flex-wrap gap-2">
              {p && p.daily_streak > 0 && <span className="tone-gold px-3 py-1 text-xs font-extrabold uppercase [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">🔥 {D.daily.streak(p.daily_streak)}</span>}
              {p?.trivia_rank && <span className="bg-black/35 px-3 py-1 text-xs font-bold [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">🏆 {d.rank(p.trivia_rank, p.trivia_players)}</span>}
            </div>
            {t && (
              <div className="relative mt-5">
                <div className="flex items-center justify-between text-[0.65rem] font-extrabold uppercase tracking-wider">
                  <span>{xpOf(p!)} {d.xp}</span>
                  <span className="opacity-85">{t.next ? d.toNext(t.toNext, tierName(t.next, locale)) : d.top}</span>
                </div>
                <div className="mt-1.5 h-3 bg-black/45 [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]"><div className="h-full bg-[linear-gradient(90deg,#fff27a,#ffd100,#ff9000)] transition-[width] duration-700" style={{ width: `${Math.max(4, Math.round(t.pct * 100))}%` }} /></div>
              </div>
            )}
          </div>
        );
      })()}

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

          {/* The road of ranks, like a trophy road: where the player is and what comes next. */}
          <div className="plate mt-6 p-5">
            <p className="eyebrow text-[0.62rem] text-soft">{d.road}</p>
            <ol className="mt-4 flex items-start justify-between gap-0.5 overflow-x-auto pb-1">
              {TIERS.map((x, i) => {
                const at = tierOf(xpOf(p)).i;
                return (
                  <li key={x.en} className="flex shrink-0 items-center gap-1">
                    {i > 0 && <span className={`h-1 w-2 -skew-x-[20deg] sm:w-8 ${i <= at ? "bg-gold" : "bg-white/10"}`} />}
                    <span className="flex flex-col items-center gap-1">
                      <span className={`hex grid size-10 place-items-center text-sm font-black sm:size-12 ${i <= at ? x.tone : "bg-white/5 text-muted"} ${i === at ? "pop drop-shadow-[0_0_12px_rgb(255_209_0/0.7)]" : ""}`}>{i + 1}</span>
                      <span className={`text-[0.55rem] font-bold uppercase sm:text-[0.6rem] ${i === at ? "text-gold" : "text-muted"}`}>{tierName(x, locale)}</span>
                      <span className="text-[0.55rem] text-muted">{x.at}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Badges to collect: earned ones lit, the rest shown as goals. */}
          <div className="plate mt-6 p-5">
            <div className="flex items-baseline justify-between">
              <p className="eyebrow text-[0.62rem] text-soft">{d.badges}</p>
              <p className="display t-gold text-2xl">{BADGES.filter((b) => b.ok(p)).length}/{BADGES.length}</p>
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {BADGES.map((b) => {
                const ok = b.ok(p), [name, how] = badgeText(b, locale);
                return (
                  <li key={b.id} className={`flex items-center gap-2.5 p-2.5 [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)] sm:flex-col sm:text-center ${ok ? "tone-gold foil" : "bg-white/5"}`}>
                    <span className={`hex grid size-11 shrink-0 place-items-center text-xl ${ok ? "bg-black/80" : "bg-black/40 grayscale opacity-40"}`}>{b.icon}</span>
                    <span className="min-w-0">
                      <span className={`block text-xs font-extrabold leading-tight ${ok ? "" : "text-soft"}`}>{name}</span>
                      <span className={`block text-[0.62rem] leading-tight ${ok ? "opacity-75" : "text-muted"}`}>{how}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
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
