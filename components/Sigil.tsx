/** KEHANET's emblem: a turning prophecy dial (original geometry, drawn here). */
export function Sigil({ size = 420, className = "" }: { size?: number; className?: string }) {
  const ticks = Array.from({ length: 120 }, (_, i) => i);
  const runes = Array.from({ length: 24 }, (_, i) => i);
  const star = Array.from({ length: 9 }, (_, i) => { const a = (i * 4 * Math.PI * 2) / 9 - Math.PI / 2; return `${200 + 92 * Math.cos(a)},${200 + 92 * Math.sin(a)}`; }).join(" ");
  // Small invented glyphs made of strokes, one per slot around the ring.
  const glyph = (k: number) => ["M-5 -6 L5 -6 M0 -6 L0 6", "M-5 6 L0 -6 L5 6", "M-5 -6 L5 6 M5 -6 L-5 6", "M-5 0 L5 0 M0 -6 L0 6 M-5 -6 L-5 6", "M-5 -6 L5 -6 L-5 6 L5 6", "M0 -6 L0 6 M-5 -2 L5 -2 M-5 2 L5 2"][k % 6];
  return (
    <svg viewBox="0 0 400 400" width={size} height={size} className={className} aria-hidden fill="none" stroke="var(--doom)">
      <defs>
        <radialGradient id="core" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#3cf08e" stopOpacity=".55" /><stop offset=".45" stopColor="#3cf08e" stopOpacity=".12" /><stop offset="1" stopColor="#3cf08e" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#core)" stroke="none" className="pulse-glow" />
      <g className="spin-slow" opacity=".7">
        <circle cx="200" cy="200" r="186" strokeWidth=".75" />
        {ticks.map((i) => <line key={i} x1="200" y1={i % 10 === 0 ? 14 : 18} x2="200" y2="24" strokeWidth={i % 10 === 0 ? 1.6 : .6} transform={`rotate(${i * 3} 200 200)`} />)}
      </g>
      <g className="spin-mid" opacity=".85">
        <circle cx="200" cy="200" r="158" strokeWidth=".75" strokeDasharray="2 6" />
        {runes.map((i) => <path key={i} d={glyph(i)} strokeWidth="1.2" transform={`rotate(${i * 15} 200 200) translate(200 58)`} />)}
        <circle cx="200" cy="200" r="138" strokeWidth=".75" />
      </g>
      <g className="spin-fast" opacity=".9">
        {Array.from({ length: 6 }, (_, i) => <path key={i} d="M200 92 A108 108 0 0 1 293.5 146" strokeWidth="2.4" transform={`rotate(${i * 60} 200 200)`} strokeLinecap="round" />)}
      </g>
      <polygon points={star} strokeWidth="1" opacity=".75" className="spin-mid" />
      <circle cx="200" cy="200" r="46" strokeWidth="1.2" />
      <circle cx="200" cy="200" r="16" fill="#3cf08e" stroke="none" className="pulse-glow" />
    </svg>
  );
}

export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none" stroke="currentColor">
      <circle cx="16" cy="16" r="14" strokeWidth="1.5" strokeDasharray="2 2.5" />
      <circle cx="16" cy="16" r="8.5" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}
