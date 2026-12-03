/**
 * Original artwork for the four modes, drawn as vectors so it stays sharp at any size and weighs almost nothing.
 * No studio imagery: a dark citadel under a red sky, a portal, an arena, two clashing sides.
 */
export type ModeSlug = "doomsday" | "mystery" | "survival" | "battle";

export const ACCENT: Record<ModeSlug, string> = { doomsday: "#ef3b3b", mystery: "#9b6bff", survival: "#3d8bff", battle: "#f0b429" };

export function ModeArt({ mode, className = "" }: { mode: ModeSlug; className?: string }) {
  const id = `art-${mode}`;
  const common = { viewBox: "0 0 400 225", preserveAspectRatio: "xMidYMid slice", className, "aria-hidden": true } as const;
  if (mode === "doomsday") return (
    <svg {...common}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a0608" /><stop offset=".62" stopColor="#5a1015" /><stop offset="1" stopColor="#12070a" /></linearGradient>
        <radialGradient id={`${id}-sun`} cx=".72" cy=".3" r=".35"><stop offset="0" stopColor="#ff6a3d" stopOpacity=".55" /><stop offset="1" stopColor="#ff6a3d" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="400" height="225" fill={`url(#${id}-sky)`} />
      <rect width="400" height="225" fill={`url(#${id}-sun)`} />
      <circle cx="290" cy="66" r="34" fill="#2a0b0e" stroke="#ff5a3d" strokeOpacity=".35" />
      {/* Far ridge, then the citadel's spires. */}
      <path d="M0 170 L60 150 L110 162 L170 140 L240 158 L300 146 L400 164 V225 H0Z" fill="#1c070a" />
      <path d="M120 225 V150 L132 120 L140 150 V112 L150 70 L160 112 V140 L172 96 L184 140 V90 L196 34 L208 90 V140 L220 96 L232 140 V112 L242 70 L252 112 V150 L262 122 L274 150 V225Z" fill="#0b0304" />
      <path d="M196 34 L200 24 L204 34Z" fill="#ff5a3d" opacity=".8" />
      {[[150, 140], [196, 120], [242, 140], [172, 160], [220, 160]].map(([x, y]) => <rect key={`${x}${y}`} x={x - 2} y={y} width="4" height="7" fill="#ff7a3d" opacity=".75" />)}
      {[[40, 60], [90, 30], [340, 120], [370, 40], [60, 110], [320, 18]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill="#ffb199" opacity=".6" />)}
      <rect y="190" width="400" height="35" fill="#070203" opacity=".7" />
    </svg>
  );
  if (mode === "mystery") return (
    <svg {...common}>
      <defs>
        <radialGradient id={`${id}-bg`} cx=".55" cy=".45" r=".7"><stop offset="0" stopColor="#2b1a5c" /><stop offset=".6" stopColor="#120b2a" /><stop offset="1" stopColor="#07060f" /></radialGradient>
        <radialGradient id={`${id}-core`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" /><stop offset=".25" stopColor="#c9b2ff" /><stop offset="1" stopColor="#6b3dff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="400" height="225" fill={`url(#${id}-bg)`} />
      <g transform="translate(220 108)" fill="none">
        {[96, 80, 66, 54, 44, 35, 27, 20].map((r, i) => (
          <ellipse key={r} rx={r * 1.15} ry={r * 0.62} transform={`rotate(${-18 + i * 14})`} stroke={i % 2 ? "#8b5cf6" : "#c4b5fd"} strokeOpacity={0.18 + i * 0.07} strokeWidth={1.4 + i * 0.25} strokeDasharray={i % 3 === 0 ? "6 9" : undefined} />
        ))}
        <circle r="26" fill={`url(#${id}-core)`} />
      </g>
      {[[60, 170, 7], [92, 46, 4], [340, 180, 6], [356, 60, 3], [128, 196, 3], [300, 30, 4]].map(([x, y, r]) => (
        <path key={`${x}${y}`} d={`M${x - r} ${y} L${x} ${y - r * 0.8} L${x + r} ${y - r * 0.2} L${x + r * 0.6} ${y + r * 0.7} L${x - r * 0.5} ${y + r * 0.8}Z`} fill="#1d1640" stroke="#8b5cf6" strokeOpacity=".4" />
      ))}
      {[[30, 30], [150, 20], [380, 110], [20, 120], [260, 205], [180, 190]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" fill="#e9ddff" opacity=".7" />)}
    </svg>
  );
  if (mode === "survival") return (
    <svg {...common}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#08142e" /><stop offset=".55" stopColor="#0c1f47" /><stop offset="1" stopColor="#050a16" /></linearGradient>
        <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7cb6ff" stopOpacity="0" /><stop offset="1" stopColor="#7cb6ff" stopOpacity=".55" /></linearGradient>
      </defs>
      <rect width="400" height="225" fill={`url(#${id}-bg)`} />
      {/* A city at the edge of the arena. */}
      <path d="M0 132 H24 V104 H40 V120 H58 V90 H74 V126 H96 V110 H118 V132 H282 V112 H300 V96 H318 V124 H336 V100 H356 V118 H378 V92 H400 V160 H0Z" fill="#0a1630" />
      <path d="M170 0 L230 0 L262 160 L138 160Z" fill={`url(#${id}-beam)`} opacity=".7" />
      <g transform="translate(200 172)" fill="none">
        <ellipse rx="190" ry="44" fill="#071022" stroke="#2f6fd6" strokeOpacity=".5" />
        <ellipse rx="140" ry="31" stroke="#3d8bff" strokeOpacity=".55" strokeWidth="1.5" />
        <ellipse rx="92" ry="20" stroke="#7cb6ff" strokeOpacity=".7" strokeWidth="2" />
        <ellipse rx="44" ry="9.5" fill="#7cb6ff" fillOpacity=".35" stroke="#cfe4ff" />
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <line key={i} x1={Math.cos(a) * 96} y1={Math.sin(a) * 21} x2={Math.cos(a) * 136} y2={Math.sin(a) * 30} stroke="#3d8bff" strokeOpacity=".45" />; })}
      </g>
      {[[40, 40], [110, 20], [300, 30], [360, 60], [250, 50]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" fill="#cfe4ff" opacity=".6" />)}
    </svg>
  );
  return (
    <svg {...common}>
      <defs>
        <linearGradient id={`${id}-l`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0b2a5c" /><stop offset="1" stopColor="#081428" /></linearGradient>
        <linearGradient id={`${id}-r`} x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5c3a08" /><stop offset="1" stopColor="#1f1205" /></linearGradient>
      </defs>
      <rect width="400" height="225" fill={`url(#${id}-r)`} />
      <path d="M0 0 H228 L172 225 H0Z" fill={`url(#${id}-l)`} />
      <path d="M228 0 L172 225" stroke="#fff3c4" strokeWidth="3" opacity=".85" />
      <path d="M228 0 L172 225" stroke="#f0b429" strokeWidth="14" opacity=".18" />
      {/* Two shards facing off across the line. */}
      <path d="M70 70 L150 112 L70 154 L96 112Z" fill="#3d8bff" fillOpacity=".35" stroke="#7cb6ff" strokeWidth="2" />
      <path d="M330 70 L250 112 L330 154 L304 112Z" fill="#f0b429" fillOpacity=".3" stroke="#ffd36b" strokeWidth="2" />
      <circle cx="200" cy="112" r="22" fill="#0c0c10" stroke="#fff3c4" strokeWidth="2" />
      <text x="200" y="119" textAnchor="middle" fontSize="19" fontWeight="900" fontStyle="italic" fill="#fff3c4" fontFamily="system-ui, sans-serif">VS</text>
      {[[30, 30], [90, 200], [360, 30], [330, 200], [130, 24], [270, 205]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill="#fff" opacity=".45" />)}
    </svg>
  );
}
