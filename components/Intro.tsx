"use client";
import { useEffect, useState } from "react";

/**
 * Opening titles, once per visit: a burst of flickering comic panels (halftone, speed lines, words of the game),
 * a red wipe, then the name slams in. About three seconds; a tap skips it; reduced-motion users never see it.
 */
const PANELS: { bg: string; cls: string; word?: string; color?: string; r: number }[] = [
  { bg: "#ec1d24", cls: "halftone", word: "?", color: "#09090a", r: -3 },
  { bg: "#09090a", cls: "speedlines", word: "DOOMSDAY", color: "#f6f3ee", r: 2 },
  { bg: "#f6f3ee", cls: "halftone-red", word: "!", color: "#ec1d24", r: -2 },
  { bg: "#09090a", cls: "halftone", word: "TAHMİN", color: "#ec1d24", r: 4 },
  { bg: "#ec1d24", cls: "speedlines", word: "18.12", color: "#fff", r: -4 },
  { bg: "#111113", cls: "halftone-red", word: "KİM?", color: "#f6f3ee", r: 3 },
  { bg: "#f6f3ee", cls: "speedlines", word: "15 SN", color: "#09090a", r: -1 },
  { bg: "#ec1d24", cls: "halftone", word: "KEHANET", color: "#09090a", r: 0 },
];

export function Intro({ name, tagline }: { name: string; tagline: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || sessionStorage.getItem("kehanet-intro")) return;
      sessionStorage.setItem("kehanet-intro", "1");
    } catch { return; }
    setShow(true);
    const t = setTimeout(() => setShow(false), 3450);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="intro fixed inset-0 z-[100] grid cursor-pointer place-items-center overflow-hidden bg-[#09090a]" onClick={() => setShow(false)} aria-hidden>
      {PANELS.map((p, i) => (
        <div key={i} className={`intro-panel absolute inset-[-6%] grid place-items-center ${p.cls}`} style={{ backgroundColor: p.bg, animationDelay: `${i * 0.17}s`, ["--r" as string]: `${p.r}deg` }}>
          <span className="display select-none text-[clamp(5rem,26vw,22rem)]" style={{ color: p.color }}>{p.word}</span>
        </div>
      ))}
      <div className="absolute inset-0 bg-[#09090a] intro-wipe" style={{ animationDuration: ".01s" }} />
      <div className="intro-title relative text-center">
        <p className="display text-[clamp(4.5rem,19vw,15rem)] leading-none text-white [text-shadow:0_0_80px_rgba(236,29,36,.55)]">{name}</p>
        <div className="intro-wipe mx-auto mt-4 h-1.5 w-[70%] bg-[#ec1d24] shadow-[0_0_30px_#ec1d24]" style={{ animationDelay: "2.05s" }} />
        <p className="eyebrow mt-4 text-white/75">{tagline}</p>
      </div>
    </div>
  );
}

/** A ribbon of words sliding sideways. */
export function Ribbon({ words }: { words: string[] }) {
  const row = [...words, ...words, ...words, ...words];
  return (
    <div className="relative -mx-4 -rotate-1 overflow-hidden border-y-2 border-black bg-doom py-3 shadow-[0_20px_60px_-20px_rgba(236,29,36,.6)]" aria-hidden>
      <div className="marquee flex w-max gap-10 whitespace-nowrap">
        {[...row, ...row].map((w, i) => (
          <span key={i} className="display flex items-center gap-10 text-2xl text-white sm:text-3xl">{w}<span className="text-black/50">✦</span></span>
        ))}
      </div>
    </div>
  );
}
