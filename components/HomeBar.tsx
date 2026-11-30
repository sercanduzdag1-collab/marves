"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";

/** The player's card at the top of the lobby, like a game's profile strip: who is playing, streak, record, rank. */
type P = { daily_streak: number; trivia_best: number | null; trivia_rank: number | null };
export function HomeBar({ locale }: { locale: Locale }) {
  const D = DICT[locale];
  const { player, ready, ask } = usePlayer();
  const [p, setP] = useState<P | null>(null);
  useEffect(() => { if (player) post<P | null>("/api/profile", player).then(setP).catch(() => {}); }, [player]);
  if (!ready) return <div className="mb-5 h-[4.75rem]" />;
  if (!player) return (
    <button type="button" onClick={() => ask(true)} className="plate plate-glow mb-5 flex w-full items-center justify-between gap-3 p-4 text-left">
      <span className="text-sm text-soft">{D.profile.noPlayer}</span>
      <span className="btn btn-gold !px-4 !py-2 !text-sm">{D.nick.title}</span>
    </button>
  );
  const stats = [p && p.daily_streak > 0 ? `🔥${p.daily_streak}` : "–", p?.trivia_best ?? "–", p?.trivia_rank ? `#${p.trivia_rank}` : "–"];
  return (
    <Link href={`/${locale}/profile`} className="plate foil mb-5 flex items-center gap-3 p-3 transition-transform hover:-translate-y-0.5">
      <span className="hex tone-gold grid size-12 shrink-0 place-items-center text-xl font-black">{[...player.nick][0]?.toLocaleUpperCase(locale)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{player.nick}</span>
        <span className="block text-xs text-muted">{D.profile.title} ▸</span>
      </span>
      <span className="grid grid-cols-3 gap-1">
        {stats.map((v, i) => (
          <span key={i} className="grid min-w-[3.1rem] place-items-center bg-black/40 px-1.5 py-1 [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">
            <span className="display tabular text-lg leading-none text-gold">{v}</span>
            <span className="text-[0.55rem] font-bold uppercase tracking-wider text-muted">{D.home.stat[i]}</span>
          </span>
        ))}
      </span>
    </Link>
  );
}
