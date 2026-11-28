"use client";
import { useEffect, useState } from "react";

/** Days, hours, minutes and seconds to a moment; each digit ticks in as it changes. */
export function Countdown({ to, units, done, size = "lg" }: { to: string; units: string[]; done: string; size?: "lg" | "sm" }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = now === null ? null : Math.max(0, new Date(to).getTime() - now);
  if (left === 0) return <p className="display glow text-4xl text-doom">{done}</p>;
  const parts = left === null ? [null, null, null, null] : [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1e3) % 60];
  const big = size === "lg";
  return (
    <div className={`grid grid-cols-4 ${big ? "gap-2 sm:gap-4" : "gap-2"}`} role="timer" aria-live="off">
      {parts.map((v, i) => (
        <div key={i} className={`plate flex flex-col items-center ${big ? "px-2 py-4 sm:px-6 sm:py-6" : "px-2 py-2"} ${i === 0 ? "!border-doom !bg-doom shadow-[0_20px_60px_-20px_rgba(236,29,36,.8)]" : ""}`}>
          <span className={`display tabular overflow-hidden ${big ? "text-[clamp(2.6rem,11vw,6.5rem)]" : "text-3xl"} ${i === 0 ? "text-white" : ""}`}>
            <span key={v ?? "x"} className="tick">{v === null ? "––" : String(v).padStart(2, "0")}</span>
          </span>
          <span className={`eyebrow mt-2 ${i === 0 ? "text-white/80" : "text-muted"} ${big ? "" : "text-[0.6rem] tracking-[0.2em]"}`}>{units[i]}</span>
        </div>
      ))}
    </div>
  );
}
