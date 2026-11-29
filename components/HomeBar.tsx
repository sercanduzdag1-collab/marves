"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";

/** A strip above the games: who is playing, their streak and record, a way to their card. */
export function HomeBar({ locale }: { locale: Locale }) {
  const D = DICT[locale];
  const { player, ready, ask } = usePlayer();
  const [p, setP] = useState<{ daily_streak: number; trivia_best: number | null } | null>(null);
  useEffect(() => { if (player) post<{ daily_streak: number; trivia_best: number | null } | null>("/api/profile", player).then(setP).catch(() => {}); }, [player]);
  if (!ready) return <div className="h-14" />;
  if (!player) return (
    <button type="button" onClick={() => ask(true)} className="plate plate-glow mb-5 flex w-full items-center justify-between gap-3 p-4 text-left">
      <span className="text-sm text-soft">{D.profile.noPlayer}</span>
      <span className="btn btn-gold !px-4 !py-2 !text-sm">{D.nick.title}</span>
    </button>
  );
  return (
    <Link href={`/${locale}/profile`} className="plate mb-5 flex items-center gap-3 p-3 pr-4 transition-transform hover:-translate-y-0.5">
      <span className="hex tone-gold grid size-11 shrink-0 place-items-center text-lg font-black">{[...player.nick][0]?.toLocaleUpperCase(locale)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{player.nick}</span>
        <span className="block text-xs text-muted">{D.profile.title} ▸</span>
      </span>
      {p && p.daily_streak > 0 && <span className="tone-gold px-2.5 py-1 text-xs font-extrabold [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">🔥 {p.daily_streak}</span>}
      {p?.trivia_best ? <span className="text-right"><span className="display t-gold block text-2xl leading-none">{p.trivia_best}</span><span className="text-[0.6rem] uppercase tracking-wider text-muted">{D.profile.best}</span></span> : null}
    </Link>
  );
}
