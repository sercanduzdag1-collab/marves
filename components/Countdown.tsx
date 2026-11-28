"use client";
import { useEffect, useState } from "react";

/** Days, hours, minutes and seconds to a moment, in glass cells; each digit slides in as it changes. */
export function Countdown({ to, units, done, size = "lg" }: { to: string; units: string[]; done: string; size?: "lg" | "sm" }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = now === null ? null : Math.max(0, new Date(to).getTime() - now);
  if (left === 0) return <p className="display glow text-4xl text-doom">{done}</p>;
  const parts = left === null ? [null, null, null, null] : [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1e3) % 60];
  const big = size === "lg";
  return (
    <div className="flex items-stretch gap-2 sm:gap-3" role="timer" aria-live="off">
      {parts.map((v, i) => (
        <div key={i} className={`flex flex-1 flex-col items-center rounded-2xl border bg-black/30 backdrop-blur-md ${i === 0 ? "border-doom/50 shadow-[0_0_40px_-12px_rgb(230_36_41/0.7)]" : "border-white/10"} ${big ? "px-2 py-5 sm:py-7" : "px-1 py-3 sm:py-4"}`}>
          <span className={`display tabular overflow-hidden leading-none ${big ? "text-[clamp(2.6rem,10vw,6rem)]" : "text-[clamp(2rem,7vw,3.25rem)]"} ${i === 0 ? "text-doom" : "text-fg"}`}>
            <span key={v ?? "x"} className="tick">{v === null ? "––" : String(v).padStart(2, "0")}</span>
          </span>
          <span className="mt-2 text-[0.6rem] font-semibold uppercase tracking-[0.25em] text-muted sm:text-[0.65rem]">{units[i]}</span>
        </div>
      ))}
    </div>
  );
}
