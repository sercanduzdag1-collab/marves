"use client";
import { useEffect, useRef, type ReactNode } from "react";

/* Small building blocks for a panel that works well on a phone: full-width fields with labels, text areas that grow,
   segmented choices, cards that open on tap and a save bar that stays in reach. */

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.7rem] font-bold uppercase tracking-[0.14em] text-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const box = "w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-base leading-snug text-fg outline-none transition-colors placeholder:text-muted focus:border-gold focus:bg-black/60";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${box} ${props.className ?? ""}`} />;
}

/** A text area that grows with its text, so a long question is always fully visible. */
export function Area({ value, onChange, placeholder, rows = 2 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const el = ref.current; if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; } }, [value]);
  return <textarea ref={ref} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${box} resize-none`} />;
}

/** Choose one of a few values with big touch targets. */
export function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: [T, string, string?][]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([v, label, tone]) => (
        <button key={String(v)} type="button" onClick={() => onChange(v)}
          className={`min-h-10 rounded-lg px-3.5 text-sm font-bold transition-colors ${value === v ? tone ?? "bg-gold text-black" : "bg-white/8 text-soft hover:bg-white/15"}`}>{label}</button>
      ))}
    </div>
  );
}

/** A switch with a label. */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex min-h-10 items-center gap-2.5 text-sm font-semibold">
      <span className={`relative inline-block h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-ok" : "bg-white/20"}`}>
        <span className={`absolute left-0 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : "translate-x-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

/** The save bar at the bottom of an open card; it stays on screen while the card is long. */
export function SaveBar({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 z-10 -mx-4 mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 bg-[#120d0d]/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5">{children}</div>;
}

export function Chip({ children, tone = "bg-white/10 text-soft" }: { children: ReactNode; tone?: string }) {
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[0.68rem] font-bold uppercase tracking-wider ${tone}`}>{children}</span>;
}
