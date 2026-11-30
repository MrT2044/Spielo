/* Eigene SVG-Symbole: Früchte, 7, Glocke, BAR, Stern. viewBox 0 0 100 100, dicke Konturen, Glanzlichter. */
import type { ReactElement } from "react";

const STROKE = { stroke: "#1a0f05", strokeWidth: 3.5, strokeLinejoin: "round" as const };

function Shine({ cx, cy, rx = 7, ry = 4, rot = -30 }: { cx: number; cy: number; rx?: number; ry?: number; rot?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" opacity={0.75} transform={`rotate(${rot} ${cx} ${cy})`} />;
}

export function Cherry() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-cherry" cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#ff6b6b" />
          <stop offset="0.6" stopColor="#d1101c" />
          <stop offset="1" stopColor="#6d0008" />
        </radialGradient>
      </defs>
      <path d="M50 12 C46 30 34 44 30 58 M50 12 C56 30 66 42 70 60" fill="none" stroke="#2e7d1f" strokeWidth={5} strokeLinecap="round" />
      <path d="M50 12 C62 6 76 10 82 20 C70 24 58 20 50 12Z" fill="#4caf2a" {...STROKE} strokeWidth={2.5} />
      <circle cx="30" cy="70" r="19" fill="url(#g-cherry)" {...STROKE} />
      <circle cx="70" cy="72" r="19" fill="url(#g-cherry)" {...STROKE} />
      <Shine cx={24} cy={62} />
      <Shine cx={64} cy={64} />
    </svg>
  );
}

export function Lemon() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-lemon" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff9a8" />
          <stop offset="0.55" stopColor="#f7d71c" />
          <stop offset="1" stopColor="#b08a00" />
        </radialGradient>
      </defs>
      <path
        d="M10 52 C10 30 32 18 50 18 C68 18 90 30 90 52 C90 72 70 84 50 84 C30 84 10 72 10 52Z M10 52 L4 50 M90 52 L96 50"
        fill="url(#g-lemon)"
        {...STROKE}
      />
      <Shine cx={34} cy={36} rx={10} ry={5} />
      <path d="M56 22 C60 14 68 12 72 14" fill="none" stroke="#3a8b22" strokeWidth={4} strokeLinecap="round" />
    </svg>
  );
}

export function Orange() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-orange" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ffd08a" />
          <stop offset="0.55" stopColor="#ff8a00" />
          <stop offset="1" stopColor="#a04500" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="54" r="34" fill="url(#g-orange)" {...STROKE} />
      {[[40, 44], [58, 40], [62, 62], [44, 66], [52, 54], [34, 58], [68, 50]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.6} fill="#c25f00" opacity={0.6} />
      ))}
      <path d="M50 20 C54 12 64 8 72 12 C66 20 58 22 50 20Z" fill="#43a52a" {...STROKE} strokeWidth={2.5} />
      <Shine cx={36} cy={38} rx={9} ry={5} />
    </svg>
  );
}

export function Plum() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-plum" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#c58bff" />
          <stop offset="0.55" stopColor="#6d2bb8" />
          <stop offset="1" stopColor="#2a0a52" />
        </radialGradient>
      </defs>
      <path d="M50 22 C76 18 88 40 84 60 C80 80 62 88 50 86 C36 88 18 80 16 60 C12 40 26 20 50 22Z" fill="url(#g-plum)" {...STROKE} />
      <path d="M50 24 C46 44 48 66 50 84" fill="none" stroke="#3a0d6e" strokeWidth={2.5} opacity={0.7} />
      <path d="M50 22 C50 14 54 10 58 8" fill="none" stroke="#5a3a1a" strokeWidth={4} strokeLinecap="round" />
      <Shine cx={32} cy={40} rx={8} ry={5} />
    </svg>
  );
}

export function Grape() {
  const berries: [number, number][] = [
    [34, 36], [50, 34], [66, 36], [26, 52], [42, 50], [58, 50], [74, 52], [34, 66], [50, 66], [66, 66], [42, 80], [58, 80],
  ];
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-grape" cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#b9f27a" />
          <stop offset="0.6" stopColor="#4fa81f" />
          <stop offset="1" stopColor="#1f5208" />
        </radialGradient>
      </defs>
      <path d="M50 26 C48 16 54 8 62 6" fill="none" stroke="#5a3a1a" strokeWidth={4} strokeLinecap="round" />
      <path d="M52 20 C40 8 22 12 18 22 C30 28 44 26 52 20Z" fill="#3f9b2a" {...STROKE} strokeWidth={2.5} />
      {berries.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={9.5} fill="url(#g-grape)" {...STROKE} strokeWidth={2.5} />
          <circle cx={x - 3} cy={y - 3} r={2.2} fill="#fff" opacity={0.7} />
        </g>
      ))}
    </svg>
  );
}

export function Melon() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id="g-melon-rind" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7be36b" />
          <stop offset="1" stopColor="#1a6b12" />
        </linearGradient>
        <linearGradient id="g-melon-flesh" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a9a" />
          <stop offset="1" stopColor="#e3203c" />
        </linearGradient>
      </defs>
      <path d="M8 40 L92 40 C92 66 72 88 50 88 C28 88 8 66 8 40Z" fill="url(#g-melon-rind)" {...STROKE} />
      <path d="M15 40 L85 40 C85 60 70 79 50 79 C30 79 15 60 15 40Z" fill="#f4f7d6" />
      <path d="M19 40 L81 40 C81 58 68 74 50 74 C32 74 19 58 19 40Z" fill="url(#g-melon-flesh)" />
      {[[32, 50], [44, 58], [56, 58], [68, 50], [50, 48], [38, 66], [62, 66]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={2.2} ry={3.5} fill="#2a0a0a" />
      ))}
      <path d="M8 40 L92 40" {...STROKE} />
      <Shine cx={28} cy={46} rx={6} ry={3} rot={0} />
    </svg>
  );
}

export function Seven() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id="g-seven" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a8a" />
          <stop offset="0.45" stopColor="#ff1a1a" />
          <stop offset="1" stopColor="#7a0000" />
        </linearGradient>
      </defs>
      <path
        d="M18 14 L84 14 L84 30 C66 46 54 66 50 90 L28 90 C32 66 44 46 60 32 L18 32Z"
        fill="url(#g-seven)"
        stroke="#ffd34d"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path
        d="M18 14 L84 14 L84 30 C66 46 54 66 50 90 L28 90 C32 66 44 46 60 32 L18 32Z"
        fill="none"
        stroke="#3a0000"
        strokeWidth={1.5}
        transform="translate(1.5 1.5)"
        opacity={0.5}
      />
      <path d="M24 18 L78 18 L78 22 L24 22Z" fill="#fff" opacity={0.55} />
    </svg>
  );
}

export function Star({ glow = true }: { glow?: boolean }) {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-star" cx="45%" cy="40%" r="65%">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="0.5" stopColor="#ffd000" />
          <stop offset="1" stopColor="#c46b00" />
        </radialGradient>
      </defs>
      {glow && <circle cx="50" cy="52" r="42" fill="#ffd000" opacity={0.18} />}
      <path
        d="M50 8 L61 38 L93 39 L68 58 L77 90 L50 71 L23 90 L32 58 L7 39 L39 38Z"
        fill="url(#g-star)"
        {...STROKE}
      />
      <path d="M50 22 L56 40 L50 36 L44 40Z" fill="#fff" opacity={0.7} />
    </svg>
  );
}

export function Bell() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id="g-bell" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a86b00" />
          <stop offset="0.35" stopColor="#ffe36b" />
          <stop offset="0.7" stopColor="#f0b400" />
          <stop offset="1" stopColor="#8a5200" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="12" r="6" fill="url(#g-bell)" {...STROKE} strokeWidth={2.5} />
      <path d="M50 16 C30 16 26 36 24 54 C22 66 14 72 12 78 L88 78 C86 72 78 66 76 54 C74 36 70 16 50 16Z" fill="url(#g-bell)" {...STROKE} />
      <rect x="10" y="76" width="80" height="8" rx="4" fill="url(#g-bell)" {...STROKE} strokeWidth={2.5} />
      <circle cx="50" cy="90" r="7" fill="#8a5200" {...STROKE} strokeWidth={2.5} />
      <path d="M36 28 C32 38 31 50 30 62" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
    </svg>
  );
}

export function Bar() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id="g-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a5a5a" />
          <stop offset="0.5" stopColor="#111" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
      </defs>
      <rect x="6" y="28" width="88" height="44" rx="8" fill="url(#g-bar)" stroke="#e8e8e8" strokeWidth={4} />
      <text
        x="50"
        y="62"
        textAnchor="middle"
        fontFamily="Impact, 'Arial Black', sans-serif"
        fontWeight={900}
        fontSize={32}
        fill="#f5f5f5"
        stroke="#ff2a6d"
        strokeWidth={1.2}
        letterSpacing={2}
      >
        BAR
      </text>
      <rect x="12" y="32" width="76" height="6" rx="3" fill="#fff" opacity={0.25} />
    </svg>
  );
}

/** Multi-Wild: Kristall-Stern mit Schriftzug. */
export function Wild() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id="g-wild" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7df9ff" />
          <stop offset="0.5" stopColor="#c86bff" />
          <stop offset="1" stopColor="#ff3ea5" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="44" r="40" fill="#c86bff" opacity={0.2} />
      <path d="M50 4 L60 32 L88 22 L70 46 L92 64 L62 60 L50 86 L38 60 L8 64 L30 46 L12 22 L40 32Z" fill="url(#g-wild)" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
      <path d="M50 4 L50 86 M12 22 L92 64 M88 22 L8 64" stroke="#fff" strokeWidth={1.2} opacity={0.6} />
      <rect x="18" y="66" width="64" height="24" rx="6" fill="#1a0033" stroke="#fff" strokeWidth={2.5} />
      <text x="50" y="85" textAnchor="middle" fontFamily="Impact, 'Arial Black', sans-serif" fontSize={20} fill="#ffe14d" letterSpacing={2}>
        WILD
      </text>
    </svg>
  );
}

export const FRUIT_SYMBOLS: Record<string, () => ReactElement> = {
  cherry: Cherry,
  lemon: Lemon,
  orange: Orange,
  plum: Plum,
  grape: Grape,
  melon: Melon,
  seven: Seven,
  star: () => <Star />,
  bell: Bell,
  bar: Bar,
  wild: Wild,
};
