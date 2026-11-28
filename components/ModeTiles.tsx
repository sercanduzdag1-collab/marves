"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";

/** The three games as equal tiles, each showing where this player stands (from this device's nickname). */
type Img = { daily: string | null; predict: string | null; play: string | null };
const ICONS = {
  daily: "M4 7h16M4 7v12a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7M4 7l1-3h14l1 3M9 12h6M9 16h4",
  predict: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 3",
  play: "M7 5v14l12-7z",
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
    { slug: "daily", t: d.daily, tone: "bg-gold text-black", status: daily?.played ? d.dailyDone(daily.played.correct) : d.dailyReady, badge: daily && daily.streak > 0 ? `🔥 ${daily.streak}` : null, done: !!daily?.played },
    { slug: "predict", t: d.predict, tone: "bg-doom text-white", status: d.picks(picks ?? 0, total), badge: null, done: picks !== null && picks >= total && total > 0 },
    { slug: "play", t: d.play, tone: "bg-[#141416] text-white", status: d.best, badge: null, done: false },
  ] as const;

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {tiles.map((x) => (
        <Link key={x.slug} href={`/${locale}/${x.slug}`} className={`panel group relative flex min-h-[11rem] flex-col overflow-hidden p-5 sm:min-h-[22rem] sm:p-7 transition-transform duration-200 hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0.5 active:translate-y-0.5 sm:min-h-64 sm:p-6 ${x.tone}`}>
          {img[x.slug] && (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel; already sized
            <img src={img[x.slug]!} alt="" className="pointer-events-none absolute inset-0 size-full object-cover opacity-25 mix-blend-luminosity transition-opacity duration-300 group-hover:opacity-40" />
          )}
          <span className="display pointer-events-none absolute right-3 top-3 text-[4.5rem] leading-none opacity-[0.14]" aria-hidden>{["01", "02", "03"][["daily", "predict", "play"].indexOf(x.slug)]}</span>
          <div className="relative flex items-start justify-between gap-3">
            <svg viewBox="0 0 24 24" className="size-7 sm:size-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[x.slug]} /></svg>
            {x.badge && <span className="mr-14 border-[2px] border-black bg-white px-2 py-0.5 text-xs font-extrabold text-black shadow-[2px_2px_0_#000]">{x.badge}</span>}
          </div>
          <p className="display relative mt-3 text-4xl sm:mt-auto sm:text-5xl">{x.t[0]}</p>
          <p className="relative mt-1 text-sm font-semibold opacity-80">{x.t[1]}</p>
          <div className="relative mt-4 flex items-center justify-between gap-3 border-t-2 border-current/20 pt-3">
            <span className={`text-xs font-bold ${x.done ? "" : "opacity-80"}`}>{x.status}</span>
            <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em]">{d.go}
              <span className="grid size-8 place-items-center border-[2px] border-black bg-white text-black shadow-[2px_2px_0_#000] transition-transform group-hover:translate-x-1">→</span>
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
