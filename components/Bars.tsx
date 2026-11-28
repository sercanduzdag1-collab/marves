import type { Locale } from "@/lib/i18n";

/** Share of votes per option, as glowing bars. */
export function Bars({ options, counts, locale, mine, right }: { options: { id: string; tr: string; en: string }[]; counts: Record<string, number>; locale: Locale; mine?: string; right?: string | null }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const top = Math.max(0, ...Object.values(counts));
  return (
    <ul className="space-y-2">
      {options.map((o) => {
        const c = counts[o.id] ?? 0, pct = total ? Math.round((c / total) * 100) : 0;
        const isRight = right === o.id, lead = c > 0 && c === top;
        return (
          <li key={o.id} className="relative overflow-hidden rounded-xl border border-line bg-black/30 px-4 py-2.5">
            <span className={`absolute inset-y-0 left-0 transition-[width] duration-700 ${isRight ? "bg-doom/30" : lead ? "bg-doom/15" : "bg-white/[0.05]"}`} style={{ width: `${pct}%` }} />
            <span className="relative flex items-center gap-3 text-sm">
              <span className={`min-w-0 flex-1 truncate ${isRight ? "font-bold text-doom" : ""}`}>{o[locale]}{mine === o.id && <span className="ml-2 text-[0.65rem] font-bold uppercase tracking-widest text-gold">●</span>}</span>
              <span className="tabular font-semibold text-soft">{pct}%</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
