export type SymbolId = string;
export type SlotSlug = "classic" | "book" | "multiwild";
export type PayCount = 2 | 3 | 4 | 5;
export type Paytable = Record<SymbolId, Partial<Record<PayCount, number>>>;
/** Grid als [Walze][Reihe], 5 × 3. */
export type Grid = SymbolId[][];
export type Pos = [reel: number, row: number];

export interface MachineConfig {
  slug: SlotSlug;
  displayName: string;
  lines: number;
  symbols: SymbolId[];
  reelStrips: SymbolId[][];
  /** Linien-Gewinne × Linieneinsatz */
  paytable: Paytable;
  /** Scatter zahlt × Gesamteinsatz, überall */
  scatter?: { symbol: SymbolId; pays: Partial<Record<PayCount, number>> };
  /** Wild ersetzt alle Symbole auf Linien */
  wild?: {
    symbol: SymbolId;
    /** Expandiert auf ganze Walze und bekommt Multiplikator */
    expandMultipliers?: { value: number; weight: number }[];
  };
  /** Buch-Freispiele mit Sondersymbol */
  bookFreeSpins?: { count: number; retrigger: number; maxTotal: number; minScatter: number };
}

export interface LineWin {
  line: number; // 1-basiert
  symbol: SymbolId;
  count: number;
  positions: Pos[];
  winCents: number;
  multiplier?: number;
}

export interface ScatterWin {
  symbol: SymbolId;
  count: number;
  positions: Pos[];
  winCents: number;
}

export interface ExpandingWin {
  symbol: SymbolId;
  reels: number[];
  winCents: number;
}

export interface SpinOutcome {
  stops: number[];
  /** Grid wie gelandet (vor Expansion) */
  grid: Grid;
  /** Grid nach Expansion (Multi-Wild) – fehlt, wenn identisch */
  finalGrid?: Grid;
  lineWins: LineWin[];
  scatterWin: ScatterWin | null;
  scatterCount: number;
  wildReels?: { reel: number; multiplier: number }[];
  expanding?: ExpandingWin | null;
  winCents: number;
  /** In Freispielen: zusätzlich gewonnene Freispiele */
  retrigger?: number;
}

export interface FreeSpinsResult {
  special: SymbolId;
  awarded: number;
  spins: SpinOutcome[];
  totalCents: number;
}

export interface SpinResult {
  stakeCents: number;
  lineBetCents: number;
  base: SpinOutcome;
  freeSpins: FreeSpinsResult | null;
  totalWinCents: number;
}
