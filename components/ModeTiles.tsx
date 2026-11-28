"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";

/** The three games as tiles, each showing where this player stands (from this device's nickname). */
type Img = { daily: string | null; predict: string | null; play: string | null };
const ICONS = {
  daily: "M8 2v3M16 2v3M3.5 9h17M5 4.5h14A1.5 1.5 0 0 1 20.5 6v13a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5zM9 14l2 2 4-4",
  predict: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z",
  play: "M8 5.5v13l10.5-6.5z",
};

export function ModeTiles({ locale, img, total }: { locale: Locale; img: Img; total: number }) {
  const d = DICT[locale].home;
  const { player } = usePlayer();
  const [daily, setDaily] = useState<{ streak: number; played: { correct: number } | null } | null>(null);
  const [picks, setPicks] = useState<number | null>(null);
  useEffect(() => {
    if (!player) { setDaily(null); setPicks(null); return; }
    post<{ streak: number; played: { correct: number } | null }>("/api/daily/me", player).then(setDaily).catch(() => {});
    post<{ picks: Record<string, string> }>("/api/predict/mine", player).then((m) => setPicks(Object.keys(m.picks ?? {}).length)).catch(() => {});
  }, [player]);

  const tiles = [
    { slug: "daily", n: "01", t: d.daily, status: daily?.played ? d.dailyDone(daily.played.correct) : d.dailyReady, badge: daily && daily.streak > 0 ? `🔥 ${daily.streak}` : null, done: !!daily?.played, feature: true },
    { slug: "predict", n: "02", t: d.predict, status: d.picks(picks ?? 0, total), badge: null, done: picks !== null && picks >= total && total > 0, feature: false },
    { slug: "play", n: "03", t: d.play, status: d.best, badge: null, done: false, feature: false },
  ] as const;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {tiles.map((x, i) => (
        <Link key={x.slug} href={`/${locale}/${x.slug}`} style={{ animationDelay: `${120 + i * 80}ms` }}
          className={`plate card-hover rise group relative flex flex-col overflow-hidden p-5 sm:p-6 md:min-h-[17rem] ${x.feature ? "plate-glow" : ""}`}>
          {img[x.slug] && (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel; already sized
            <img src={img[x.slug]!} alt="" className="pointer-events-none absolute inset-0 size-full object-cover opacity-30 transition-[opacity,transform] duration-700 group-hover:scale-105 group-hover:opacity-45" />
          )}
          {/* A red light that wakes up on hover. */}
          <span className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-doom/25 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 to-transparent" />
          <div className="relative flex items-start justify-between">
            <span className={`grid size-11 place-items-center rounded-full border ${x.feature ? "border-doom/50 bg-doom/15 text-doom" : "border-white/12 bg-white/5 text-fg"}`}>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[x.slug]} /></svg>
            </span>
            <span className="display text-sm tracking-[0.2em] text-muted">{x.n}</span>
          </div>
          <div className="relative mt-auto pt-5 md:pt-8">
            <div className="flex items-center gap-3">
              <p className="display text-4xl sm:text-5xl">{x.t[0]}</p>
              {x.badge && <span className="rounded-full border border-ember/40 bg-ember/10 px-2.5 py-0.5 text-xs font-bold text-ember">{x.badge}</span>}
            </div>
            <p className="mt-2 max-w-xs text-sm text-soft">{x.t[1]}</p>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
              <span className={`flex items-center gap-2 text-xs font-medium ${x.done ? "text-ok" : "text-soft"}`}>
                <span className={`size-1.5 rounded-full ${x.done ? "bg-ok" : "bg-doom"}`} />{x.status}
              </span>
              <span className="grid size-9 place-items-center rounded-full border border-white/15 transition-all duration-300 group-hover:border-doom group-hover:bg-doom">
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
