/* Eigene SVG-Symbole für den Buch-Slot (Maya-Dschungeltempel). Vollständig eigenständig gestaltet. */
import type { ReactElement } from "react";

const INK = "#1b130a";

/** Kartenwerte als Steinrelief mit farbiger Einlage. */
function StoneLetter({ text, color, id }: { text: string; color: string; id: string }) {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id={`st-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8cfb8" />
          <stop offset="1" stopColor="#7d7260" />
        </linearGradient>
        <linearGradient id={`in-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.3" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="80" height="80" rx="10" fill={`url(#st-${id})`} stroke={INK} strokeWidth="3" />
      <rect x="16" y="16" width="68" height="68" rx="6" fill="none" stroke="#5c5343" strokeWidth="2" strokeDasharray="4 3" />
      <text
        x="50"
        y="68"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontWeight={900}
        fontSize={text.length > 1 ? 40 : 50}
        fill={`url(#in-${id})`}
        stroke={INK}
        strokeWidth="2.5"
        paintOrder="stroke"
      >
        {text}
      </text>
    </svg>
  );
}

export function JadeMask() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-jade" cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="#9ef0c4" />
          <stop offset="0.5" stopColor="#1f9a63" />
          <stop offset="1" stopColor="#0b4a2c" />
        </radialGradient>
      </defs>
      <path d="M50 8 C74 8 86 24 86 46 C86 70 70 92 50 92 C30 92 14 70 14 46 C14 24 26 8 50 8Z" fill="url(#g-jade)" stroke={INK} strokeWidth="3.5" />
      {/* Mosaikfugen */}
      <path d="M22 34 L78 34 M18 56 L82 56 M50 8 L50 34 M34 34 L30 56 M66 34 L70 56 M38 76 L62 76" stroke="#0b3d25" strokeWidth="1.5" opacity="0.6" />
      {/* Augen aus Muschel/Obsidian */}
      <path d="M26 44 C32 38 40 38 44 44 C40 48 32 48 26 44Z" fill="#f4f1e6" stroke={INK} strokeWidth="2" />
      <path d="M56 44 C60 38 68 38 74 44 C68 48 60 48 56 44Z" fill="#f4f1e6" stroke={INK} strokeWidth="2" />
      <circle cx="35" cy="44" r="3.5" fill={INK} />
      <circle cx="65" cy="44" r="3.5" fill={INK} />
      <path d="M50 46 L45 62 L55 62Z" fill="#167a4d" stroke={INK} strokeWidth="2" />
      <path d="M36 72 C44 78 56 78 64 72 C58 70 42 70 36 72Z" fill="#c43b2a" stroke={INK} strokeWidth="2" />
      {/* Gold-Ohrspulen */}
      <circle cx="12" cy="50" r="7" fill="#e8b93a" stroke={INK} strokeWidth="2.5" />
      <circle cx="88" cy="50" r="7" fill="#e8b93a" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="36" cy="22" rx="9" ry="4" fill="#fff" opacity="0.5" transform="rotate(-20 36 22)" />
    </svg>
  );
}

export function CalendarStone() {
  const rays = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-cal" cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor="#f0d9a0" />
          <stop offset="0.6" stopColor="#b8945a" />
          <stop offset="1" stopColor="#6b5230" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="44" fill="url(#g-cal)" stroke={INK} strokeWidth="3.5" />
      <circle cx="50" cy="50" r="34" fill="none" stroke={INK} strokeWidth="2" />
      {rays.map((a) => (
        <path key={a} d="M50 8 L54 16 L46 16Z" fill="#7a5c2e" stroke={INK} strokeWidth="1" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="22" fill="#2b8c8c" stroke={INK} strokeWidth="2.5" />
      {/* Glyphen-Gesicht (eigene Stilisierung) */}
      <rect x="40" y="42" width="7" height="5" rx="2" fill="#f4f1e6" stroke={INK} strokeWidth="1.5" />
      <rect x="53" y="42" width="7" height="5" rx="2" fill="#f4f1e6" stroke={INK} strokeWidth="1.5" />
      <path d="M42 57 L58 57 L55 62 L45 62Z" fill="#e8b93a" stroke={INK} strokeWidth="1.5" />
      <circle cx="50" cy="32" r="3" fill="#e8b93a" stroke={INK} strokeWidth="1.2" />
      <circle cx="50" cy="68" r="3" fill="#e8b93a" stroke={INK} strokeWidth="1.2" />
      <circle cx="32" cy="50" r="3" fill="#e8b93a" stroke={INK} strokeWidth="1.2" />
      <circle cx="68" cy="50" r="3" fill="#e8b93a" stroke={INK} strokeWidth="1.2" />
    </svg>
  );
}

export function JaguarStatue() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id="g-jag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.5" stopColor="#d9a02a" />
          <stop offset="1" stopColor="#7a5210" />
        </linearGradient>
      </defs>
      {/* Sockel */}
      <path d="M16 82 L84 82 L90 94 L10 94Z" fill="#6f6a5c" stroke={INK} strokeWidth="3" />
      {/* Kopf – frontal, stilisiert */}
      <path d="M22 26 L32 10 L42 22 L58 22 L68 10 L78 26 C86 40 84 62 72 74 C64 82 36 82 28 74 C16 62 14 40 22 26Z" fill="url(#g-jag)" stroke={INK} strokeWidth="3.5" />
      {/* Fleckenmuster als Rosetten */}
      {[[34, 34], [66, 34], [28, 52], [72, 52], [50, 30]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill="none" stroke="#4a2e05" strokeWidth="2" />
      ))}
      {/* Jade-Augen */}
      <path d="M33 44 L45 46 L40 52Z" fill="#2fd08a" stroke={INK} strokeWidth="2" />
      <path d="M67 44 L55 46 L60 52Z" fill="#2fd08a" stroke={INK} strokeWidth="2" />
      <path d="M44 58 L56 58 L50 65Z" fill="#3a2205" />
      <path d="M38 68 C44 74 56 74 62 68" fill="none" stroke={INK} strokeWidth="2.5" />
      <path d="M43 69 L45 75 M57 69 L55 75" stroke="#fff" strokeWidth="2.5" />
      <ellipse cx="38" cy="24" rx="7" ry="3" fill="#fff" opacity="0.5" transform="rotate(-25 38 24)" />
    </svg>
  );
}

/** Eigene Figur: Abenteurerin mit Expeditionshut, Zopf und Fackel. */
export function Explorer() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <radialGradient id="g-sky" cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffe3a3" />
          <stop offset="1" stopColor="#e07b2a" />
        </radialGradient>
        <linearGradient id="g-flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff5a00" />
          <stop offset="0.6" stopColor="#ffb400" />
          <stop offset="1" stopColor="#fff3a0" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="92" height="92" rx="12" fill="url(#g-sky)" stroke={INK} strokeWidth="3" />
      {/* Fackel */}
      <path d="M80 40 L74 74" stroke="#5a3514" strokeWidth="5" strokeLinecap="round" />
      <path d="M80 42 C70 34 76 22 80 14 C84 22 92 32 80 42Z" fill="url(#g-flame)" stroke={INK} strokeWidth="2" />
      {/* Schultern / Weste */}
      <path d="M18 96 C20 78 32 70 50 70 C68 70 80 78 82 96Z" fill="#6b7a3a" stroke={INK} strokeWidth="3" />
      <path d="M44 72 L50 86 L56 72" fill="#f0e6cf" stroke={INK} strokeWidth="2" />
      {/* Zopf */}
      <path d="M66 46 C74 56 72 68 66 76" fill="none" stroke="#5c2d12" strokeWidth="7" strokeLinecap="round" />
      {/* Gesicht */}
      <ellipse cx="50" cy="50" rx="16" ry="19" fill="#e8b48a" stroke={INK} strokeWidth="3" />
      <path d="M43 48 L46 48 M54 48 L57 48" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M44 59 C48 62 52 62 56 59" fill="none" stroke="#9b3b2a" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M34 44 C36 34 46 30 56 32 C62 33 66 38 66 46 C60 40 46 38 34 44Z" fill="#6b3416" />
      {/* Expeditionshut */}
      <path d="M22 34 C30 30 70 30 78 34 C72 37 28 37 22 34Z" fill="#c9a66b" stroke={INK} strokeWidth="2.5" />
      <path d="M34 33 C34 20 42 14 50 14 C58 14 66 20 66 33Z" fill="#d9b97e" stroke={INK} strokeWidth="2.5" />
      <path d="M34 29 L66 29" stroke="#7a4f1c" strokeWidth="3" />
    </svg>
  );
}

/** Codex: aufgeklapptes Faltbuch mit Jade-Einband und Goldglyphe (Wild + Scatter). */
export function Codex() {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id="g-codex" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3fd38f" />
          <stop offset="1" stopColor="#0b4a2c" />
        </linearGradient>
        <radialGradient id="g-codex-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffe066" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffe066" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="url(#g-codex-glow)" />
      <path d="M16 18 L50 24 L84 18 L84 82 L50 88 L16 82Z" fill="url(#g-codex)" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M50 24 L50 88" stroke={INK} strokeWidth="3" />
      <path d="M20 22 L46 27 L46 82 L20 78Z" fill="none" stroke="#e8b93a" strokeWidth="2" />
      <path d="M80 22 L54 27 L54 82 L80 78Z" fill="none" stroke="#e8b93a" strokeWidth="2" />
      {/* Goldglyphen: Raute mit Auge links, Punkt-Strich-Zahl rechts */}
      <path d="M33 40 L42 52 L33 64 L24 52Z" fill="none" stroke="#ffd34d" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="33" cy="52" r="3.5" fill="#ffd34d" />
      <circle cx="62" cy="44" r="3" fill="#ffd34d" />
      <circle cx="72" cy="44" r="3" fill="#ffd34d" />
      <rect x="58" y="51" width="18" height="4" rx="2" fill="#ffd34d" />
      <rect x="58" y="58" width="18" height="4" rx="2" fill="#ffd34d" />
      <rect x="28" y="66" width="44" height="12" rx="3" fill="#1a0f05" stroke="#ffd34d" strokeWidth="1.5" />
      <text x="50" y="75.5" textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize="9" fill="#ffd34d" letterSpacing="1.5">
        CODEX
      </text>
    </svg>
  );
}

export const MAYA_SYMBOLS: Record<string, () => ReactElement> = {
  ten: () => <StoneLetter text="10" color="#3b82f6" id="10" />,
  jack: () => <StoneLetter text="J" color="#a855f7" id="j" />,
  queen: () => <StoneLetter text="Q" color="#ec4899" id="q" />,
  king: () => <StoneLetter text="K" color="#16a34a" id="k" />,
  ace: () => <StoneLetter text="A" color="#dc2626" id="a" />,
  mask: JadeMask,
  calendar: CalendarStone,
  jaguar: JaguarStatue,
  explorer: Explorer,
  codex: Codex,
};
