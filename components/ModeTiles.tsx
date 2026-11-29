"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { Bolt } from "./Bolt";

/** The three games as energy tiles, each showing where this player stands (from this device's nickname). */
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
    { slug: "daily", tone: "tone-gold", title: "text-white ink", bolt: ["#fff", "#ff6a00"], t: d.daily, status: daily?.played ? d.dailyDone(daily.played.correct) : d.dailyReady, badge: daily && daily.streak > 0 ? `🔥 ${daily.streak}` : null },
    { slug: "predict", tone: "tone-violet", title: "t-gold", bolt: ["#fff6b0", "#ffd100"], t: d.predict, status: d.picks(picks ?? 0, total), badge: null },
    { slug: "play", tone: "tone-cyan", title: "t-gold", bolt: ["#ffffff", "#2f8cff"], t: d.play, status: d.best, badge: null },
  ] as const;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {tiles.map((x, i) => (
        <Link key={x.slug} href={`/${locale}/${x.slug}`} style={{ animationDelay: `${i * 90}ms` }}
          className={`plate streaks rise group relative flex min-h-[11.5rem] flex-col overflow-hidden p-5 transition-transform duration-200 hover:-translate-y-1 sm:min-h-[22rem] sm:p-7 ${x.tone}`}>
          {img[x.slug] && (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel; already sized
            <img src={img[x.slug]!} alt="" className="pointer-events-none absolute inset-0 size-full object-cover opacity-35 mix-blend-luminosity transition-[opacity,transform] duration-500 group-hover:scale-105 group-hover:opacity-50" />
          )}
          {/* Light: a glow and a bolt that flickers. */}
          <span className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-white/25 blur-3xl transition-opacity duration-300 group-hover:opacity-70" />
          <Bolt className="zap pointer-events-none absolute -right-2 -top-6 h-48 w-14 rotate-12 opacity-90 sm:h-64 sm:w-20" color={x.bolt[0]} glow={x.bolt[1]} />
          <div className="relative flex items-start justify-between gap-3">
            <span className="hex grid size-12 place-items-center bg-black/35 shadow-inner">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[x.slug]} /></svg>
            </span>
            {x.badge && <span className="mr-12 bg-black/45 px-2.5 py-1 text-xs font-extrabold text-white [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">{x.badge}</span>}
          </div>
          <div className="relative mt-auto pt-6">
            <p className={`display text-5xl sm:text-6xl ${x.title}`}>{x.t[0]}</p>
            <p className="mt-2 max-w-xs text-sm font-semibold opacity-90">{x.t[1]}</p>
            <div className="mt-5 flex items-center justify-between gap-3 bg-black/30 py-2 pl-3 pr-2 [clip-path:polygon(8px_0,100%_0,100%_100%,0_100%,0_8px)]">
              <span className="text-xs font-bold">{x.status}</span>
              <span className="btn btn-gold !px-5 !py-2 !text-sm">{d.go} ▸</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
