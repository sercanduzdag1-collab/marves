"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { Bolt } from "./Bolt";

/**
 * The lobby, laid out like a game's: today's daily set as the featured mission, the other two games as cards beside it.
 * Each shows where this player stands (from this device's nickname).
 */
type Img = { daily: string | null; predict: string | null; play: string | null };
type Slug = keyof Img;
const ICONS: Record<Slug, string> = {
  daily: "M8 2v3M16 2v3M3.5 9h17M5 4.5h14A1.5 1.5 0 0 1 20.5 6v13a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5zM9 14l2 2 4-4",
  predict: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z",
  play: "M8 5.5v13l10.5-6.5z",
};

/** Time until the next daily set: a new day starts at midnight in Istanbul (21:00 UTC). */
function useNextDaily(on: boolean) {
  const [left, setLeft] = useState("");
  useEffect(() => {
    if (!on) return;
    const tick = () => {
      const now = new Date(), next = new Date(now);
      next.setUTCHours(21, 0, 0, 0);
      if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
      const m = Math.ceil((next.getTime() - now.getTime()) / 60000);
      setLeft(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`);
    };
    tick(); const t = setInterval(tick, 30000); return () => clearInterval(t);
  }, [on]);
  return left;
}

function Photo({ src }: { src: string | null }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element -- uploaded in the panel; already sized
  return <img src={src} alt="" className="pointer-events-none absolute inset-0 size-full object-cover opacity-35 mix-blend-luminosity transition-[opacity,transform] duration-500 group-hover:scale-105 group-hover:opacity-50" />;
}
const Icon = ({ slug, big }: { slug: Slug; big?: boolean }) => (
  <span className={`hex grid shrink-0 place-items-center bg-black/35 shadow-inner ${big ? "size-12" : "size-10"}`}>
    <svg viewBox="0 0 24 24" className={big ? "size-6" : "size-5"} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[slug]} /></svg>
  </span>
);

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
  const done = !!daily?.played;
  const next = useNextDaily(done);

  const side = [
    { slug: "predict" as const, tone: "tone-violet", bolt: ["#fff6b0", "#ffd100"], t: d.predict, status: d.picks(picks ?? 0, total), meter: picks !== null ? picks / total : null },
    { slug: "play" as const, tone: "tone-cyan", bolt: ["#ffffff", "#2f8cff"], t: d.play, status: d.best, meter: null },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
      {/* Featured: today's mission. */}
      <Link href={`/${locale}/daily`} className="plate streaks rise group tone-gold relative col-span-2 flex min-h-[14rem] flex-col overflow-hidden p-5 transition-transform duration-200 hover:-translate-y-1 sm:p-7 md:row-span-2 md:min-h-[26rem]">
        <Photo src={img.daily} />
        <span className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-white/30 blur-3xl" />
        <Bolt className="zap pointer-events-none absolute -right-2 -top-6 h-52 w-16 rotate-12 opacity-90 sm:h-72 sm:w-24" color="#fff" glow="#ff6a00" />
        <div className="relative flex items-center gap-3">
          <Icon slug="daily" big />
          <span className="bg-black px-2.5 py-1 text-[0.62rem] font-extrabold uppercase tracking-[0.2em] text-gold [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">{d.today}</span>
          {daily && daily.streak > 0 && <span className="mr-14 ml-auto bg-black/45 px-2.5 py-1 text-xs font-extrabold text-white [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">🔥 {daily.streak}</span>}
        </div>
        <div className="relative mt-auto pt-6">
          <p className="display ink text-6xl text-white sm:text-7xl">{d.daily[0]}</p>
          <p className="mt-2 max-w-xs text-sm font-semibold opacity-90">{d.daily[1]}</p>
          <div className="mt-4 flex gap-1.5" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-2.5 flex-1 -skew-x-[20deg] ${done && i < (daily?.played?.correct ?? 0) ? "bg-ok" : done ? "bg-black/50" : "bg-black/25"}`} />)}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 bg-black/30 py-2 pl-3 pr-2 [clip-path:polygon(8px_0,100%_0,100%_100%,0_100%,0_8px)]">
            <span className="text-xs font-bold">{done ? `${d.dailyDone(daily!.played!.correct)}${next ? ` · ${d.next(next)}` : ""}` : d.dailyReady}</span>
            <span className="btn btn-doom !px-5 !py-2 !text-sm">{d.go} ▸</span>
          </div>
        </div>
      </Link>

      {side.map((x, i) => (
        <Link key={x.slug} href={`/${locale}/${x.slug}`} style={{ animationDelay: `${(i + 1) * 90}ms` }}
          className={`plate streaks rise group relative flex min-h-[12.5rem] flex-col overflow-hidden p-4 transition-transform duration-200 hover:-translate-y-1 sm:p-6 md:min-h-0 ${x.tone}`}>
          <Photo src={img[x.slug]} />
          <span className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-white/25 blur-3xl" />
          <Bolt className="zap pointer-events-none absolute -right-3 -top-6 h-36 w-11 rotate-12 opacity-80 sm:h-48 sm:w-14" color={x.bolt[0]} glow={x.bolt[1]} />
          <div className="relative"><Icon slug={x.slug} /></div>
          <div className="relative mt-auto pt-4">
            <p className="display t-gold text-[2.1rem] leading-none sm:text-5xl">{x.t[0]}</p>
            <p className="mt-1.5 hidden text-sm font-semibold opacity-90 sm:block">{x.t[1]}</p>
            {x.meter !== null && <div className="mt-3 h-1.5 bg-black/35"><div className="h-full bg-gold" style={{ width: `${Math.round(x.meter * 100)}%` }} /></div>}
            <p className="mt-2 text-[0.7rem] font-bold leading-tight opacity-90">{x.status}</p>
            <span className="btn btn-gold mt-3 w-full !px-3 !py-2 !text-sm">{d.go} ▸</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
