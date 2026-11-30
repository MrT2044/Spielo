import type { MachineConfig, Paytable, PayCount } from "@/games/slots/types";

/** Serialisierbare Infos für den Client (ohne Walzenstreifen-Logik). */
export type MachineInfo = {
  slug: string;
  displayName: string;
  lines: number;
  symbols: string[];
  paytable: Paytable;
  scatter: { symbol: string; pays: Partial<Record<PayCount, number>> } | null;
  wildSymbol: string | null;
  hasFreeSpins: boolean;
  rules: string[];
  initialGrid: string[][];
};

const RULES: Record<string, string[]> = {
  classic: ["Kirsche zahlt schon ab 2 auf einer Linie.", "Stern ist Scatter und zahlt überall."],
  book: [
    "Codex ist Wild (ersetzt alle Symbole) und Scatter zugleich. Eine Linie nur aus Codex zahlt nicht als Linie.",
    "3 oder mehr Codex irgendwo: Scatter-Gewinn + 10 Freispiele.",
    "Vor den Freispielen wird ein Sondersymbol gewählt. Erscheint es auf genug Walzen (Premium ab 2, sonst ab 3 – nicht benachbart nötig), expandiert es und zahlt zusätzlich auf allen 10 Linien.",
    "3+ Codex in Freispielen: +10 Freispiele.",
  ],
  multiwild: [
    "Wild erscheint nur auf Walze 2, 3 und 4, expandiert auf die ganze Walze und bekommt einen Multiplikator ×2, ×3 oder ×5.",
    "Läuft ein Gewinn durch mehrere Wild-Walzen, werden die Multiplikatoren multipliziert.",
  ],
};

export function toMachineInfo(cfg: MachineConfig): MachineInfo {
  return {
    slug: cfg.slug,
    displayName: cfg.displayName,
    lines: cfg.lines,
    symbols: cfg.symbols,
    paytable: cfg.paytable,
    scatter: cfg.scatter ?? null,
    wildSymbol: cfg.wild?.symbol ?? null,
    hasFreeSpins: !!cfg.bookFreeSpins,
    rules: RULES[cfg.slug] ?? [],
    initialGrid: cfg.reelStrips.map((s, r) => [s[r * 3], s[r * 3 + 1], s[r * 3 + 2]]),
  };
}
