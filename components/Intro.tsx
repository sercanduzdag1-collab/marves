"use client";
import { useEffect, useState } from "react";
import { ACCENT, ModeArt, type ModeSlug } from "./ModeArt";

/**
 * Opening titles, once per visit (about three seconds; a tap or "Skip" ends them; never shown with reduced motion):
 * the four game modes slam onto a dark page as panels, one by one, each in its own artwork and colour; the camera
 * dives into the page; the name drops in letter by letter over a line drawn in the four mode colours; then the whole
 * curtain lifts to reveal the site.
 */
const PANELS: { mode: ModeSlug; area: string; top: string; sub: string; r: number; k?: number }[] = [
  { mode: "doomsday", area: "1 / 1 / 2 / 3", top: "Doomsday", sub: "Challenge", r: -1.5 },
  { mode: "mystery", area: "1 / 3 / 3 / 4", top: "Multiverse", sub: "Mystery", r: 1.5, k: 0.62 },
  { mode: "survival", area: "2 / 1 / 3 / 2", top: "Survival", sub: "Mode", r: 1 },
  { mode: "battle", area: "2 / 2 / 3 / 3", top: "Battle", sub: "Quiz", r: -1 },
];

export function Intro({ name, tagline, skip }: { name: string; tagline: string; skip: string }) {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    try {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || sessionStorage.getItem("kehanet-intro")) return;
      sessionStorage.setItem("kehanet-intro", "1");
    } catch { return; }
    setShow(true);
    const a = setTimeout(() => setLeaving(true), 2900), b = setTimeout(() => setShow(false), 3600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  useEffect(() => { if (show) { document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; }; } }, [show]);
  if (!show) return null;
  const end = () => { setLeaving(true); setTimeout(() => setShow(false), 650); };
  return (
    <div className={`fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-[#07090d] ${leaving ? "op-lift" : ""}`} onClick={end} aria-hidden>
      {/* The page: the four modes slam in as panels, then the camera dives in. */}
      <div className="op-dive absolute inset-0 grid place-items-center p-4 sm:p-10">
        <div className="grid h-[min(80vh,640px)] w-[min(94vw,980px)] grid-cols-3 grid-rows-2 gap-2.5 sm:gap-4">
          {PANELS.map((p, i) => (
            <div key={p.mode} className="op-slam relative flex flex-col justify-end overflow-hidden rounded-2xl bg-[#0b0e14] p-3 sm:p-5"
              style={{ gridArea: p.area, animationDelay: `${0.1 + i * 0.16}s`, ["--r" as string]: `${p.r}deg`, boxShadow: `inset 0 0 0 2px ${ACCENT[p.mode]}, 0 0 40px -12px ${ACCENT[p.mode]}` }}>
              <ModeArt mode={p.mode} className="absolute inset-0 size-full" />
              <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_9_13/0)_35%,rgb(7_9_13/0.9)_100%)]" />
              <p lang="en" className="relative">
                <span className="display block leading-[0.95] text-white [text-shadow:0_3px_0_#000,0_0_24px_rgb(0_0_0/0.6)]" style={{ fontSize: `calc(clamp(1.5rem,6.2vw,4.4rem) * ${p.k ?? 1})` }}>{p.top}</span>
                <span className="display block text-[clamp(1rem,3.6vw,2.4rem)] leading-none" style={{ color: ACCENT[p.mode], textShadow: "0 2px 0 #000" }}>{p.sub}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
      {/* The name, letter by letter, over a line in the four mode colours. */}
      <div className="op-title absolute inset-0 grid place-items-center bg-[radial-gradient(60%_50%_at_50%_50%,#17213a_0%,#07090d_72%)]">
        <div className="text-center">
          <p className="display t-gold flex justify-center text-[clamp(4.5rem,18vw,13rem)] leading-none">
            {[...name].map((ch, i) => <span key={i} className="op-letter inline-block" style={{ animationDelay: `${1.45 + i * 0.06}s` }}>{ch}</span>)}
          </p>
          <span className="op-line mx-auto mt-4 flex h-1.5 w-[72%] gap-1">
            {PANELS.map((p) => <span key={p.mode} className="flex-1 rounded-full" style={{ background: ACCENT[p.mode], boxShadow: `0 0 18px ${ACCENT[p.mode]}` }} />)}
          </span>
          <p className="op-fade eyebrow mt-5 text-white/70">{tagline}</p>
        </div>
      </div>
      <button type="button" onClick={(e) => { e.stopPropagation(); end(); }} className="absolute bottom-[calc(1.5rem+env(safe-area-inset-bottom))] right-6 z-10 rounded-full border border-white/25 px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.25em] text-white/70 hover:text-white">{skip} →</button>
    </div>
  );
}
