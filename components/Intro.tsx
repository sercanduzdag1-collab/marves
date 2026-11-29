"use client";
import { useEffect, useState } from "react";

/**
 * Opening titles, once per visit (about three seconds; a tap or "Skip" ends them; never shown with reduced motion):
 * four comic panels slam onto a dark page one by one, the camera dives into the page, the name drops in letter by
 * letter over a red line that draws itself, then the whole curtain lifts to reveal the site.
 */
const PANELS = [
  { area: "1 / 1 / 2 / 3", bg: "linear-gradient(150deg,#ff4b45,#ec1d24 55%,#a90f15)", dots: "rgba(255,255,255,.12)", word: "TAHMİN", color: "#ffd21f", r: -1.5 },
  { area: "1 / 3 / 3 / 4", bg: "linear-gradient(150deg,#fff36b,#ffd100 55%,#ffb000)", dots: "rgba(0,0,0,.12)", word: "?", color: "#2a1300", r: 1.5 },
  { area: "2 / 1 / 3 / 2", bg: "linear-gradient(150deg,#3d95ff,#0b5cc7 55%,#06327a)", dots: "rgba(255,255,255,.14)", word: "18.12", color: "#fff", r: 1 },
  { area: "2 / 2 / 3 / 3", bg: "linear-gradient(150deg,#6fd96f,#3db54a 55%,#1f7a2b)", dots: "rgba(255,255,255,.12)", word: "KİM?", color: "#fff", r: -1 },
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
    <div className={`fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-[#0d0b0b] ${leaving ? "op-lift" : ""}`} onClick={end} aria-hidden>
      {/* The comic page: panels slam in, then the camera dives in. */}
      <div className="op-dive absolute inset-0 grid place-items-center p-5 sm:p-10">
        <div className="grid h-[min(78vh,640px)] w-[min(92vw,980px)] grid-cols-3 grid-rows-2 gap-3 sm:gap-4">
          {PANELS.map((p, i) => (
            <div key={i} className="op-slam relative grid place-items-center overflow-hidden shadow-[inset_0_0_0_2px_rgba(255,255,255,.35)] [clip-path:polygon(14px_0,100%_0,100%_calc(100%-14px),calc(100%-14px)_100%,0_100%,0_14px)]"
              style={{ gridArea: p.area, background: p.bg, animationDelay: `${0.1 + i * 0.16}s`, ["--r" as string]: `${p.r}deg` }}>
              <span className="absolute inset-0" style={{ backgroundImage: `radial-gradient(${p.dots} 1.6px, transparent 2px)`, backgroundSize: "9px 9px" }} />
              <span className="display relative text-[clamp(2.6rem,9vw,7rem)] leading-none" style={{ color: p.color }}>{p.word}</span>
            </div>
          ))}
        </div>
      </div>
      {/* The name, letter by letter, over a red line. */}
      <div className="op-title absolute inset-0 grid place-items-center bg-[radial-gradient(60%_50%_at_50%_50%,#8a0f15_0%,#0d0b0b_70%)]">
        <div className="text-center">
          <p className="display t-gold flex justify-center text-[clamp(4.5rem,18vw,13rem)] leading-none">
            {[...name].map((ch, i) => <span key={i} className="op-letter inline-block" style={{ animationDelay: `${1.45 + i * 0.06}s` }}>{ch}</span>)}
          </p>
          <span className="op-line mx-auto mt-4 block h-1.5 w-[72%] bg-[#e62429] shadow-[0_0_24px_#e62429]" />
          <p className="op-fade eyebrow mt-5 text-white/70">{tagline}</p>
        </div>
      </div>
      <button type="button" onClick={(e) => { e.stopPropagation(); end(); }} className="absolute bottom-6 right-6 z-10 rounded-full border border-white/25 px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.25em] text-white/70 hover:text-white">{skip} →</button>
    </div>
  );
}
