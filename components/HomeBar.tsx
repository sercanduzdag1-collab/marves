"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { tierName, tierOf, xpOf, type Stats } from "@/lib/progress";

/** Who is playing, their rank and streak; a way to their card. */
type P = Stats & { daily_streak: number };
export function HomeBar({ locale }: { locale: Locale }) {
  const D = DICT[locale];
  const { player, ready, ask } = usePlayer();
  const [p, setP] = useState<P | null>(null);
  useEffect(() => { if (player) post<P | null>("/api/profile", player).then(setP).catch(() => {}); }, [player]);
  if (!ready) return <div className="mb-5 h-[4.25rem]" />;
  if (!player) return (
    <button type="button" onClick={() => ask(true)} className="plate plate-glow mb-5 flex w-full items-center justify-between gap-3 p-4 text-left">
      <span className="text-sm text-soft">{D.profile.noPlayer}</span>
      <span className="btn btn-gold !px-4 !py-2 !text-sm">{D.nick.title}</span>
    </button>
  );
  const t = p ? tierOf(xpOf(p)) : null;
  return (
    <Link href={`/${locale}/profile`} className="plate mb-5 flex items-center gap-3 p-3 pr-4 transition-transform hover:-translate-y-0.5">
      <span className="hex tone-gold grid size-11 shrink-0 place-items-center text-lg font-black">{[...player.nick][0]?.toLocaleUpperCase(locale)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{player.nick}</span>
        <span className="block text-[0.65rem] font-extrabold uppercase tracking-wider text-gold">{t ? tierName(t.tier, locale) : D.profile.title} ▸</span>
      </span>
      {p && p.daily_streak > 0 && <span className="tone-gold px-2.5 py-1 text-xs font-extrabold [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">🔥 {p.daily_streak}</span>}
    </Link>
  );
}
