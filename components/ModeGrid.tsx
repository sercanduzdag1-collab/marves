"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";
import { post, usePlayer } from "@/lib/player";
import { ACCENT, ModeArt, type ModeSlug } from "./ModeArt";

/** The four game modes as large cards in one design system, each with its own artwork and accent. */
export const MODES: ModeSlug[] = ["doomsday", "mystery", "survival", "battle"];
type Mine = Partial<Record<ModeSlug, { best: number }>>;

const BarsIcon = () => <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden><rect x="1" y="9" width="3" height="6" rx=".5" /><rect x="6.5" y="5" width="3" height="10" rx=".5" /><rect x="12" y="1" width="3" height="14" rx=".5" /></svg>;
const ClockIcon = () => <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><circle cx="8" cy="8" r="6.5" /><path d="M8 4.5V8l2.5 1.5" strokeLinecap="round" /></svg>;

export function ModeGrid({ locale }: { locale: Locale }) {
  const g = DICT[locale].game;
  const { player } = usePlayer();
  const [mine, setMine] = useState<Mine>({});
  useEffect(() => {
    if (!player) { setMine({}); return; }
    post<Mine | null>("/api/modes/me", player).then((m) => setMine(m ?? {})).catch(() => {});
  }, [player]);

  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
      {MODES.map((m, i) => {
        const x = g.modes[m], best = mine[m]?.best;
        return (
          <Link key={m} href={`/${locale}/play/${m}`} style={{ "--accent": ACCENT[m], animationDelay: `${i * 70}ms` } as React.CSSProperties}
            className="mode-card rise group">
            <ModeArt mode={m} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-[1.04]" />
            <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_8_12/0.05)_0%,rgb(6_8_12/0.35)_45%,rgb(6_8_12/0.94)_100%)]" />
            <div className="relative flex items-start justify-between gap-2 p-4">
              {m === "doomsday" ? <span className="mode-tag">{g.event}</span> : <span />}
              {best ? <span className="rounded-full bg-black/55 px-2.5 py-1 text-[0.7rem] font-semibold text-white/85 backdrop-blur">{g.best}: <b className="tabular text-white">{best}</b></span> : null}
            </div>
            <div className="relative mt-auto flex items-end gap-3 p-4 pt-0 sm:p-5 sm:pt-0">
              <div className="min-w-0 flex-1">
                <h2 className="text-[1.45rem] font-extrabold leading-tight tracking-tight text-white sm:text-[1.65rem]">{x.name}</h2>
                <p className="mt-1 text-sm leading-snug text-white/75">{x.desc}</p>
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/70">
                  <span className="inline-flex items-center gap-1.5"><span style={{ color: ACCENT[m] }}><BarsIcon /></span>{g.diff}: <b className="font-semibold text-white">{x.diff}</b></span>
                  <span className="inline-flex items-center gap-1.5"><ClockIcon />{x.time}</span>
                </p>
              </div>
              <span className="mode-go" aria-hidden>
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
