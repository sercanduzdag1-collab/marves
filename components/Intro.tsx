"use client";
import { useEffect, useState } from "react";

/**
 * Opening titles, once per visit (about three seconds; a tap or "Skip" ends them; never shown with reduced motion):
 * four comic panels slam onto a dark page one by one, the camera dives into the page, the name drops in letter by
 * letter over a red line that draws itself, then the whole curtain lifts to reveal the site.
 */
const PANELS = [
  { area: "1 / 1 / 2 / 3", bg: "#ec1d24", dots: "rgba(0,0,0,.28)", word: "TAHMİN", color: "#fff", r: -1.5 },
  { area: "1 / 3 / 3 / 4", bg: "#ffd23f", dots: "rgba(0,0,0,.18)", word: "?", color: "#0a0a0b", r: 1.5 },
  { area: "2 / 1 / 3 / 2", bg: "#f6f3ee", dots: "rgba(236,29,36,.35)", word: "18.12", color: "#ec1d24", r: 1 },
  { area: "2 / 2 / 3 / 3", bg: "#141416", dots: "rgba(255,255,255,.12)", word: "KİM?", color: "#ffd23f", r: -1 },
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
    <div className={`fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-[#070708] ${leaving ? "op-lift" : ""}`} onClick={end} aria-hidden>
      {/* The comic page: panels slam in, then the camera dives in. */}
      <div className="op-dive absolute inset-0 grid place-items-center p-5 sm:p-10">
        <div className="grid h-[min(78vh,640px)] w-[min(92vw,980px)] grid-cols-3 grid-rows-2 gap-3 sm:gap-4">
          {PANELS.map((p, i) => (
            <div key={i} className="op-slam relative grid place-items-center overflow-hidden border-[3px] border-black shadow-[6px_6px_0_#000]"
              style={{ gridArea: p.area, background: p.bg, animationDelay: `${0.1 + i * 0.16}s`, ["--r" as string]: `${p.r}deg` }}>
              <span className="absolute inset-0" style={{ backgroundImage: `radial-gradient(${p.dots} 1.6px, transparent 2px)`, backgroundSize: "9px 9px" }} />
              <span className="display relative text-[clamp(2.6rem,9vw,7rem)] leading-none" style={{ color: p.color }}>{p.word}</span>
            </div>
          ))}
        </div>
      </div>
      {/* The name, letter by letter, over a red line. */}
      <div className="op-title absolute inset-0 grid place-items-center bg-[radial-gradient(60%_50%_at_50%_50%,#1a0607_0%,#070708_70%)]">
        <div className="text-center">
          <p className="display flex justify-center text-[clamp(4.5rem,18vw,13rem)] leading-none text-gold [text-shadow:0.05em_0.05em_0_#000] [-webkit-text-stroke:0.03em_#000] [paint-order:stroke_fill]">
            {[...name].map((ch, i) => <span key={i} className="op-letter inline-block" style={{ animationDelay: `${1.45 + i * 0.06}s` }}>{ch}</span>)}
          </p>
          <span className="op-line mx-auto mt-4 block h-1.5 w-[72%] bg-[#ec1d24] shadow-[0_0_24px_#ec1d24]" />
          <p className="op-fade eyebrow mt-5 text-white/70">{tagline}</p>
        </div>
      </div>
      <button type="button" onClick={(e) => { e.stopPropagation(); end(); }} className="absolute bottom-6 right-6 z-10 rounded-full border border-white/25 px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.25em] text-white/70 hover:text-white">{skip} →</button>
    </div>
  );
}
