"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";

/** Below the four modes: the daily set and the film predictions, as two slim rows with where this player stands. */
export function ModeTiles({ locale, total }: { locale: Locale; total: number }) {
  const D = DICT[locale], d = D.home, g = D.game;
  const { player } = usePlayer();
  const [daily, setDaily] = useState<{ played: { correct: number } | null } | null>(null);
  const [picks, setPicks] = useState<number | null>(null);
  useEffect(() => {
    if (!player) { setDaily(null); setPicks(null); return; }
    post<{ played: { correct: number } | null }>("/api/daily/me", player).then(setDaily).catch(() => {});
    post<{ picks: Record<string, string> }>("/api/predict/mine", player).then((m) => setPicks(Object.keys(m.picks ?? {}).length)).catch(() => {});
  }, [player]);
  const rows = [
    { href: "daily", t: g.dailyLink, status: daily?.played ? d.dailyDone(daily.played.correct) : d.dailyReady, color: "#3d8bff",
      icon: "M8 2v3M16 2v3M3.5 9h17M5 4.5h14A1.5 1.5 0 0 1 20.5 6v13a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5z" },
    { href: "predict", t: g.predictLink, status: d.picks(picks ?? 0, total), color: "#f0b429",
      icon: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" },
  ];
  return (
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-white/45">{g.more}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((x) => (
          <Link key={x.href} href={`/${locale}/${x.href}`} className="g-panel flex min-h-[4.5rem] items-center gap-3 px-4 py-3 transition-transform hover:-translate-y-0.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: `${x.color}26`, color: x.color }}>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={x.icon} /></svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{x.t[0]}</span>
              <span className="block truncate text-xs text-white/55">{x.status}</span>
            </span>
            <span className="text-white/40" aria-hidden>›</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
