/** A jagged bolt of light (original drawing), for energy accents on tiles and titles. */
export function Bolt({ className = "", color = "#fff6b0", glow = "#ffc61a" }: { className?: string; color?: string; glow?: string }) {
  return (
    <svg viewBox="0 0 60 200" className={className} aria-hidden fill="none" style={{ filter: `drop-shadow(0 0 6px ${glow}) drop-shadow(0 0 14px ${glow})` }}>
      <path d="M34 2 L14 78 L30 80 L8 198 L50 64 L32 62 L46 2 Z" fill={color} />
      <path d="M38 10 L24 70 L36 72 L20 150" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
    </svg>
  );
}
