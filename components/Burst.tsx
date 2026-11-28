/** A comic "pow" burst with a word in it. */
export function Burst({ text, sub, className = "", color = "#ffd23f" }: { text: string; sub?: string; className?: string; color?: string }) {
  const pts = Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? 62 : 100, a = (i / 28) * Math.PI * 2; return `${110 + r * Math.cos(a)},${110 + r * Math.sin(a) * 0.86}`; }).join(" ");
  return (
    <div className={`relative grid place-items-center [container-type:inline-size] ${className}`} aria-hidden>
      <svg viewBox="0 0 220 220" className="absolute inset-0 size-full drop-shadow-[6px_6px_0_#000]"><polygon points={pts} fill={color} stroke="#000" strokeWidth="5" strokeLinejoin="round" /></svg>
      <div className="relative text-center leading-none text-black">
        <p className="display text-[clamp(1.6rem,22cqw,2.6rem)]">{text}</p>
        {sub && <p className="mt-1 text-[0.62rem] font-extrabold uppercase tracking-[0.2em]">{sub}</p>}
      </div>
    </div>
  );
}
