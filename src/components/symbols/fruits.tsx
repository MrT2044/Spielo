/*
 * Eigene SVG-Symbole: Früchte, 7, Glocke, BAR, Stern, Wild. viewBox 0 0 100 100.
 * Stil: plastisch – Grundverlauf mit Lichtseite oben links, dunkle Kante, weiches Glanzlicht,
 * Kontaktschatten unten. Alles selbst gezeichnet.
 */
import type { ReactElement } from "react";

const OUT = "#1a0f06";

/** Weicher Kontaktschatten unter dem Symbol. */
function Ground({ cx = 50, cy = 92, rx = 30 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={4.5} fill="#000" opacity={0.28} filter="url(#sym-soft)" />;
}

/** Gemeinsame Filter (identische ids in jeder Instanz sind unproblematisch). */
function Defs({ children }: { children?: React.ReactNode }) {
  return (
    <defs>
      <filter id="sym-soft" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="2" />
      </filter>
      <filter id="sym-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="1.4" />
      </filter>
      {children}
    </defs>
  );
}

/** Glanzlicht: weiche Ellipse + harter Punkt. */
function Spec({ cx, cy, rx = 7, ry = 4, rot = -30, dot = true }: { cx: number; cy: number; rx?: number; ry?: number; rot?: number; dot?: boolean }) {
  return (
    <g transform={`rotate(${rot} ${cx} ${cy})`}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" opacity={0.55} filter="url(#sym-glow)" />
      {dot && <ellipse cx={cx - rx * 0.2} cy={cy - ry * 0.1} rx={rx * 0.35} ry={ry * 0.35} fill="#fff" opacity={0.95} />}
    </g>
  );
}

function Leaf({ d, id = "leaf" }: { d: string; id?: string }) {
  return (
    <>
      <path d={d} fill={`url(#g-${id})`} stroke={OUT} strokeWidth={2.2} strokeLinejoin="round" />
    </>
  );
}

const LEAF_GRAD = (
  <linearGradient id="g-leaf" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor="#9be35a" />
    <stop offset="0.55" stopColor="#3f9b22" />
    <stop offset="1" stopColor="#1d5a0c" />
  </linearGradient>
);

export function Cherry() {
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <radialGradient id="g-cherry" cx="34%" cy="28%" r="78%">
          <stop offset="0" stopColor="#ff9a9a" />
          <stop offset="0.25" stopColor="#f0283a" />
          <stop offset="0.7" stopColor="#a5001a" />
          <stop offset="1" stopColor="#4a0008" />
        </radialGradient>
        {LEAF_GRAD}
      </Defs>
      <Ground rx={36} />
      <path d="M52 10 C47 28 36 44 31 58" fill="none" stroke="#3d2410" strokeWidth={5} strokeLinecap="round" />
      <path d="M52 10 C57 28 66 42 70 60" fill="none" stroke="#3d2410" strokeWidth={5} strokeLinecap="round" />
      <path d="M52 10 C47 28 36 44 31 58" fill="none" stroke="#7a5a2a" strokeWidth={1.6} strokeLinecap="round" />
      <Leaf d="M53 11 C64 3 80 6 86 17 C73 22 60 19 53 11Z" />
      <path d="M56 12 C66 12 74 14 82 17" fill="none" stroke="#1d5a0c" strokeWidth={1.2} opacity={0.7} />
      {[
        [30, 70],
        [70, 72],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={19.5} fill="url(#g-cherry)" stroke={OUT} strokeWidth={2.6} />
          <path d={`M${x - 14} ${y + 6} A 15 15 0 0 0 ${x + 12} ${y + 10}`} fill="none" stroke="#ff6b6b" strokeWidth={1.6} opacity={0.5} />
          <Spec cx={x - 7} cy={y - 8} rx={6.5} ry={4} />
        </g>
      ))}
    </svg>
  );
}

export function Lemon() {
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <radialGradient id="g-lemon" cx="36%" cy="30%" r="80%">
          <stop offset="0" stopColor="#fffbd0" />
          <stop offset="0.3" stopColor="#ffe83a" />
          <stop offset="0.75" stopColor="#e0b400" />
          <stop offset="1" stopColor="#7a5a00" />
        </radialGradient>
        {LEAF_GRAD}
      </Defs>
      <Ground rx={38} />
      <path
        d="M6 54 C6 32 28 20 50 20 C72 20 94 32 94 54 C94 74 72 86 50 86 C28 86 6 74 6 54Z"
        fill="url(#g-lemon)"
        stroke={OUT}
        strokeWidth={2.6}
      />
      <path d="M6 54 C4 52 2 52 1 53 C2 56 4 56 6 55Z M94 54 C96 52 98 52 99 53 C98 56 96 56 94 55Z" fill="#c9a000" stroke={OUT} strokeWidth={1.6} />
      {[[30, 46], [44, 60], [62, 44], [70, 64], [52, 36], [24, 64], [80, 52]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.1} fill="#b38f00" opacity={0.5} />
      ))}
      <Leaf d="M54 22 C58 12 70 8 78 12 C72 22 62 24 54 22Z" />
      <Spec cx={32} cy={36} rx={12} ry={5} rot={-15} />
    </svg>
  );
}

export function Orange() {
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <radialGradient id="g-orange" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ffe1b0" />
          <stop offset="0.28" stopColor="#ffa21a" />
          <stop offset="0.75" stopColor="#e05e00" />
          <stop offset="1" stopColor="#6e2800" />
        </radialGradient>
        {LEAF_GRAD}
      </Defs>
      <Ground rx={32} />
      <circle cx="50" cy="55" r="35" fill="url(#g-orange)" stroke={OUT} strokeWidth={2.6} />
      {Array.from({ length: 26 }, (_, i) => {
        const a = i * 2.4;
        const r = 8 + ((i * 37) % 24);
        return <circle key={i} cx={50 + Math.cos(a) * r} cy={55 + Math.sin(a) * r} r={0.9} fill="#a84300" opacity={0.45} />;
      })}
      <circle cx="50" cy="22" r="3" fill="#6a4a10" stroke={OUT} strokeWidth={1.2} />
      <Leaf d="M51 21 C55 10 67 6 76 10 C70 19 60 23 51 21Z" />
      <Spec cx={36} cy={38} rx={10} ry={6} />
    </svg>
  );
}

export function Plum() {
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <radialGradient id="g-plum" cx="34%" cy="28%" r="80%">
          <stop offset="0" stopColor="#d9b0ff" />
          <stop offset="0.3" stopColor="#8a3fd6" />
          <stop offset="0.75" stopColor="#4a137e" />
          <stop offset="1" stopColor="#1c0436" />
        </radialGradient>
        {LEAF_GRAD}
      </Defs>
      <Ground rx={33} />
      <path d="M50 22 C77 17 90 40 86 61 C82 81 63 89 50 87 C35 89 16 81 14 61 C10 40 24 18 50 22Z" fill="url(#g-plum)" stroke={OUT} strokeWidth={2.6} />
      <path d="M50 24 C45 44 47 66 50 85" fill="none" stroke="#2a0850" strokeWidth={2.2} opacity={0.7} />
      <path d="M52 24 C48 44 50 66 52 85" fill="none" stroke="#c38bff" strokeWidth={1} opacity={0.35} />
      <path d="M50 22 C50 14 54 9 59 6" fill="none" stroke="#4a2c10" strokeWidth={4} strokeLinecap="round" />
      <Leaf d="M57 9 C66 4 78 7 82 15 C72 18 62 16 57 9Z" />
      {/* Duftfilm (Reif) */}
      <ellipse cx="66" cy="62" rx="13" ry="16" fill="#fff" opacity={0.08} />
      <Spec cx={31} cy={40} rx={8} ry={5} />
    </svg>
  );
}

export function Grape() {
  const berries: [number, number][] = [
    [34, 36], [50, 33], [66, 36], [26, 51], [42, 49], [58, 49], [74, 51], [34, 65], [50, 64], [66, 65], [42, 79], [58, 79], [50, 91],
  ];
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <radialGradient id="g-grape" cx="36%" cy="30%" r="75%">
          <stop offset="0" stopColor="#d8ffa8" />
          <stop offset="0.35" stopColor="#7bcf3a" />
          <stop offset="0.8" stopColor="#2f7a12" />
          <stop offset="1" stopColor="#123d04" />
        </radialGradient>
        {LEAF_GRAD}
      </Defs>
      <path d="M50 27 C48 16 54 8 62 5" fill="none" stroke="#4a2c10" strokeWidth={4} strokeLinecap="round" />
      <Leaf d="M52 20 C40 7 20 10 16 22 C29 29 44 27 52 20Z" />
      {berries.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={9.6} fill="url(#g-grape)" stroke={OUT} strokeWidth={2} />
          <ellipse cx={x - 3} cy={y - 3.5} rx={2.8} ry={1.8} fill="#fff" opacity={0.8} transform={`rotate(-30 ${x - 3} ${y - 3.5})`} />
        </g>
      ))}
    </svg>
  );
}

export function Melon() {
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <linearGradient id="g-melon-rind" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7be36b" />
          <stop offset="0.5" stopColor="#2f9a24" />
          <stop offset="1" stopColor="#0f4a0a" />
        </linearGradient>
        <radialGradient id="g-melon-flesh" cx="50%" cy="10%" r="90%">
          <stop offset="0" stopColor="#ffb0b8" />
          <stop offset="0.5" stopColor="#ff3d55" />
          <stop offset="1" stopColor="#b3001c" />
        </radialGradient>
      </Defs>
      <Ground rx={40} />
      <path d="M6 38 L94 38 C94 66 73 89 50 89 C27 89 6 66 6 38Z" fill="url(#g-melon-rind)" stroke={OUT} strokeWidth={2.6} />
      {[20, 34, 50, 66, 80].map((x, i) => (
        <path key={i} d={`M${x} 40 C${x + (x - 50) * 0.1} 60 ${x + (x - 50) * 0.15} 75 ${50 + (x - 50) * 0.6} 87`} fill="none" stroke="#0f4a0a" strokeWidth={2} opacity={0.5} />
      ))}
      <path d="M13 38 L87 38 C87 60 71 80 50 80 C29 80 13 60 13 38Z" fill="#f2f6d2" />
      <path d="M17 38 L83 38 C83 57 69 74 50 74 C31 74 17 57 17 38Z" fill="url(#g-melon-flesh)" />
      {[[31, 48], [43, 57], [57, 57], [69, 48], [50, 46], [37, 65], [63, 65], [50, 68]].map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={2.1} ry={3.4} fill="#1a0505" transform={`rotate(${(x - 50) * 1.2} ${x} ${y})`} />
          <ellipse cx={x - 0.6} cy={y - 1.2} rx={0.6} ry={1} fill="#fff" opacity={0.6} />
        </g>
      ))}
      <path d="M6 38 L94 38" stroke={OUT} strokeWidth={2.6} />
      <path d="M20 41 L80 41" stroke="#fff" strokeWidth={1.5} opacity={0.5} />
    </svg>
  );
}

export function Seven() {
  const d = "M18 12 L84 12 L84 29 C66 45 55 66 51 91 L27 91 C31 66 43 45 59 31 L18 31Z";
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <linearGradient id="g-seven" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb0b0" />
          <stop offset="0.18" stopColor="#ff2a2a" />
          <stop offset="0.6" stopColor="#c00000" />
          <stop offset="1" stopColor="#5a0000" />
        </linearGradient>
        <linearGradient id="g-seven-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff7c2" />
          <stop offset="0.4" stopColor="#ffcf33" />
          <stop offset="0.7" stopColor="#b37400" />
          <stop offset="1" stopColor="#ffe27a" />
        </linearGradient>
      </Defs>
      <Ground rx={26} cx={46} />
      {/* Tiefe / Extrusion */}
      <path d={d} fill="#4a0000" transform="translate(3 3)" />
      <path d={d} fill="url(#g-seven)" stroke="url(#g-seven-rim)" strokeWidth={4.5} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={OUT} strokeWidth={1.2} strokeLinejoin="round" transform="translate(0.4 0.4)" opacity={0.5} />
      <path d="M23 16 L79 16 L79 20 L23 20Z" fill="#fff" opacity={0.6} />
      <path d="M56 36 C47 48 41 62 38 80" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.35} />
      {/* Funkeln */}
      <path d="M82 8 L84 13 L89 15 L84 17 L82 22 L80 17 L75 15 L80 13Z" fill="#fff" opacity={0.9} />
    </svg>
  );
}

export function Star({ glow = true }: { glow?: boolean }) {
  const pts = "M50 6 L61.5 37 L94 38 L68.5 58 L77.5 91 L50 72 L22.5 91 L31.5 58 L6 38 L38.5 37Z";
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <radialGradient id="g-star" cx="45%" cy="38%" r="65%">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="0.35" stopColor="#ffd84a" />
          <stop offset="0.8" stopColor="#e08a00" />
          <stop offset="1" stopColor="#7a3f00" />
        </radialGradient>
      </Defs>
      {glow && <circle cx="50" cy="50" r="44" fill="#ffd000" opacity={0.22} filter="url(#sym-soft)" />}
      <path d={pts} fill="#6a3500" transform="translate(2 3)" />
      <path d={pts} fill="url(#g-star)" stroke={OUT} strokeWidth={2.4} strokeLinejoin="round" />
      {/* Facetten */}
      {[[50, 6], [94, 38], [77.5, 91], [22.5, 91], [6, 38]].map(([x, y], i) => (
        <path key={i} d={`M50 52 L${x} ${y}`} stroke="#fff" strokeWidth={1.1} opacity={0.45} />
      ))}
      {[[61.5, 37], [68.5, 58], [50, 72], [31.5, 58], [38.5, 37]].map(([x, y], i) => (
        <path key={i} d={`M50 52 L${x} ${y}`} stroke="#a85a00" strokeWidth={1.1} opacity={0.5} />
      ))}
      <Spec cx={44} cy={30} rx={6} ry={3.5} rot={-20} />
    </svg>
  );
}

export function Bell() {
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <linearGradient id="g-bell" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7a4a00" />
          <stop offset="0.25" stopColor="#ffe27a" />
          <stop offset="0.4" stopColor="#fff6cc" />
          <stop offset="0.65" stopColor="#e0a400" />
          <stop offset="1" stopColor="#6a3e00" />
        </linearGradient>
      </Defs>
      <Ground rx={36} />
      <circle cx="50" cy="11" r="6" fill="url(#g-bell)" stroke={OUT} strokeWidth={2.2} />
      <path d="M50 15 C29 15 25 36 23 54 C21 66 13 72 11 78 L89 78 C87 72 79 66 77 54 C75 36 71 15 50 15Z" fill="url(#g-bell)" stroke={OUT} strokeWidth={2.6} />
      <rect x="9" y="76" width="82" height="9" rx="4.5" fill="url(#g-bell)" stroke={OUT} strokeWidth={2.2} />
      <circle cx="50" cy="90" r="6.5" fill="#7a4a00" stroke={OUT} strokeWidth={2} />
      <path d="M34 28 C30 40 29 52 28 64" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.75} />
      <path d="M30 62 C40 66 60 66 70 62" fill="none" stroke="#7a4a00" strokeWidth={1.5} opacity={0.5} />
    </svg>
  );
}

export function Bar() {
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <linearGradient id="g-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a6a6a" />
          <stop offset="0.45" stopColor="#1b1b1b" />
          <stop offset="0.55" stopColor="#000" />
          <stop offset="1" stopColor="#2a2a2a" />
        </linearGradient>
        <linearGradient id="g-bar-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#9a9a9a" />
          <stop offset="1" stopColor="#e8e8e8" />
        </linearGradient>
      </Defs>
      <Ground rx={40} cy={80} />
      <rect x="5" y="27" width="90" height="46" rx="9" fill="#111" transform="translate(2 3)" />
      <rect x="5" y="27" width="90" height="46" rx="9" fill="url(#g-bar)" stroke="url(#g-bar-rim)" strokeWidth={4} />
      <text
        x="50"
        y="62"
        textAnchor="middle"
        fontFamily="Impact, 'Arial Black', sans-serif"
        fontWeight={900}
        fontSize={33}
        fill="#fff"
        stroke="#ff2a6d"
        strokeWidth={1.4}
        letterSpacing={2}
      >
        BAR
      </text>
      <rect x="11" y="31" width="78" height="7" rx="3.5" fill="#fff" opacity={0.22} />
    </svg>
  );
}

/** Multi-Wild: Kristall-Stern mit Schriftzug. */
export function Wild() {
  return (
    <svg viewBox="0 0 100 100">
      <Defs>
        <linearGradient id="g-wild" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9ffcff" />
          <stop offset="0.45" stopColor="#c86bff" />
          <stop offset="1" stopColor="#ff3ea5" />
        </linearGradient>
      </Defs>
      <circle cx="50" cy="44" r="40" fill="#c86bff" opacity={0.3} filter="url(#sym-soft)" />
      <path d="M50 4 L60 32 L88 22 L70 46 L92 64 L62 60 L50 86 L38 60 L8 64 L30 46 L12 22 L40 32Z" fill="url(#g-wild)" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
      <path d="M50 4 L50 86 M12 22 L92 64 M88 22 L8 64" stroke="#fff" strokeWidth={1.2} opacity={0.6} />
      <rect x="17" y="66" width="66" height="25" rx="6" fill="#1a0033" stroke="#fff" strokeWidth={2.5} />
      <text x="50" y="86" textAnchor="middle" fontFamily="Impact, 'Arial Black', sans-serif" fontSize={21} fill="#ffe14d" letterSpacing={2}>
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
