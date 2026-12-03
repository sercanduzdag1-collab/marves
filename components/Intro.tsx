"use client";
import { useEffect, useState } from "react";

/**
 * Opening titles, once per visit (about two and a half seconds; a tap or "Skip" ends them; never shown with reduced
 * motion). On a dark navy screen four rings open like a portal, one in each mode's colour; the name settles in the
 * middle over a line drawn in the same four colours; the four mode names appear; then everything fades away.
 */
const RINGS = ["#ef3b3b", "#9b6bff", "#3d8bff", "#f0b429"];
const MODES = ["Doomsday", "Mystery", "Survival", "Battle"];

export function Intro({ name, tagline, skip }: { name: string; tagline: string; skip: string }) {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    try {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || sessionStorage.getItem("kehanet-intro")) return;
      sessionStorage.setItem("kehanet-intro", "1");
    } catch { return; }
    setShow(true);
    const a = setTimeout(() => setLeaving(true), 2500), b = setTimeout(() => setShow(false), 3000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  useEffect(() => { if (show) { document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; }; } }, [show]);
  if (!show) return null;
  const end = () => { setLeaving(true); setTimeout(() => setShow(false), 450); };
  return (
    <div className={`fixed inset-0 z-[100] grid cursor-pointer place-items-center overflow-hidden bg-[radial-gradient(70%_55%_at_50%_45%,#131b2e_0%,#07090d_70%)] ${leaving ? "op-out" : ""}`} onClick={end} aria-hidden>
      {/* The portal: four thin rings opening one after another. */}
      <div className="pointer-events-none absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2">
        {RINGS.map((c, i) => (
          <span key={c} className="op-ring absolute left-1/2 top-1/2 block rounded-full"
            style={{ width: `${54 + i * 16}vmin`, height: `${54 + i * 16}vmin`, marginLeft: `-${27 + i * 8}vmin`, marginTop: `-${27 + i * 8}vmin`,
              border: `1.5px solid ${c}`, opacity: 0, boxShadow: `0 0 28px -8px ${c}, inset 0 0 28px -12px ${c}`, animationDelay: `${0.05 + i * 0.12}s` }} />
        ))}
        <span className="op-core absolute left-1/2 top-1/2 block size-[36vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(120_150_255/0.28),transparent_65%)]" />
      </div>
      <div className="relative text-center">
        <p className="op-word display t-gold text-[clamp(4rem,17vw,11rem)] leading-none">{name}</p>
        <div className="mx-auto mt-4 flex h-1 w-[min(70vw,520px)] gap-1">
          {RINGS.map((c, i) => <span key={c} className="op-seg flex-1 rounded-full" style={{ background: c, boxShadow: `0 0 14px ${c}`, animationDelay: `${0.95 + i * 0.09}s` }} />)}
        </div>
        <p className="op-fade mt-5 text-sm font-semibold uppercase tracking-[0.3em] text-white/70">{tagline}</p>
        <p lang="en" className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[0.7rem] font-bold uppercase tracking-[0.25em]">
          {MODES.map((m, i) => <span key={m} className="op-fade" style={{ color: RINGS[i], animationDelay: `${1.45 + i * 0.1}s` }}>{m}</span>)}
        </p>
      </div>
      <button type="button" onClick={(e) => { e.stopPropagation(); end(); }} className="absolute bottom-[calc(1.5rem+env(safe-area-inset-bottom))] right-6 z-10 rounded-full border border-white/20 px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.25em] text-white/70 hover:text-white">{skip} →</button>
    </div>
  );
}
