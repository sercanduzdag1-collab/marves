"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";

/** Doomsday predictions, up front on the home page: time left to make your calls and how many you have made. */
export function PredictBanner({ locale, total, lockAt }: { locale: Locale; total: number; lockAt: string | null }) {
  const D = DICT[locale], g = D.game;
  const { player } = usePlayer();
  const [picks, setPicks] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!player) { setPicks(null); return; }
    post<{ picks: Record<string, string> }>("/api/predict/mine", player).then((m) => setPicks(Object.keys(m.picks ?? {}).length)).catch(() => {});
  }, [player]);
  const ms = lockAt && now !== null ? new Date(lockAt).getTime() - now : null;
  const open = ms === null || ms > 0;
  const left = ms !== null && ms > 0 ? (ms >= 864e5 ? g.daysLeft(Math.floor(ms / 864e5)) : g.hoursLeft(Math.max(1, Math.floor(ms / 36e5)))) : null;
  const done = picks ?? 0;
  return (
    <Link href={`/${locale}/predict`} style={{ "--accent": "#f0b429" } as React.CSSProperties}
      className="mode-card rise group mb-6 !min-h-0 !flex-row items-center gap-4 p-4 sm:p-5">
      <span className="absolute inset-0 bg-[radial-gradient(120%_140%_at_100%_0%,rgb(240_180_41/0.22),transparent_55%),linear-gradient(120deg,#151a24,#0b0e14)]" />
      <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-[#f0b429]/15 text-[#f0b429] sm:size-14">
        <svg viewBox="0 0 24 24" className="size-6 sm:size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" /></svg>
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-extrabold leading-tight sm:text-xl">{g.predictLink[0]}</span>
          {left && <span className="rounded-md bg-[#f0b429] px-1.5 py-0.5 text-[0.65rem] font-extrabold text-black">{left}</span>}
        </span>
        <span className="mt-0.5 block text-sm text-white/65">{open ? g.predictLead : D.predict.locked}</span>
        <span className="mt-2 flex items-center gap-2">
          <span className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[#f0b429]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
          <span className="tabular text-xs text-white/60">{done}/{total}</span>
        </span>
      </span>
      <span className="mode-go relative" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </span>
    </Link>
  );
}

/** Below the four modes: the daily set, with where this player stands today. */
export function DailyRow({ locale }: { locale: Locale }) {
  const D = DICT[locale], d = D.home, g = D.game;
  const { player } = usePlayer();
  const [daily, setDaily] = useState<{ played: { correct: number } | null } | null>(null);
  useEffect(() => {
    if (!player) { setDaily(null); return; }
    post<{ played: { correct: number } | null }>("/api/daily/me", player).then(setDaily).catch(() => {});
  }, [player]);
  return (
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-white/45">{g.more}</p>
      <Link href={`/${locale}/daily`} className="g-panel flex min-h-[4.5rem] items-center gap-3 px-4 py-3 transition-transform hover:-translate-y-0.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#3d8bff]/15 text-[#3d8bff]">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 2v3M16 2v3M3.5 9h17M5 4.5h14A1.5 1.5 0 0 1 20.5 6v13a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5z" /></svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{g.dailyLink[0]}</span>
          <span className="block truncate text-xs text-white/55">{daily?.played ? d.dailyDone(daily.played.correct) : `${g.dailyLink[1]} · ${d.dailyReady}`}</span>
        </span>
        <span className="text-white/40" aria-hidden>›</span>
      </Link>
    </div>
  );
}
