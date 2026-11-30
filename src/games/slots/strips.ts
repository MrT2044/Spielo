import { seededRng } from "@/lib/rng";
import type { SymbolId } from "./types";

/**
 * Baut einen Walzenstreifen deterministisch aus Symbol-Häufigkeiten.
 * `spaced`-Symbole (Scatter/Wild) werden gleichmäßig verteilt, mit Abstand ≥ 3 → max. 1× pro sichtbarem Fenster.
 */
export function buildStrip(counts: Record<SymbolId, number>, spaced: SymbolId[], seed: number): SymbolId[] {
  const rng = seededRng(seed);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const strip: (SymbolId | null)[] = Array(total).fill(null);

  const spacedList = spaced.flatMap((s) => Array(counts[s] ?? 0).fill(s) as SymbolId[]);
  if (spacedList.length * 3 > total) throw new Error("Zu viele Spaced-Symbole für Streifenlänge");
  const offset = rng.int(total);
  spacedList.forEach((s, i) => {
    strip[(offset + Math.floor((i * total) / spacedList.length)) % total] = s;
  });

  const rest = Object.entries(counts)
    .filter(([s]) => !spaced.includes(s))
    .flatMap(([s, n]) => Array(n).fill(s) as SymbolId[]);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  let k = 0;
  for (let i = 0; i < total; i++) if (strip[i] === null) strip[i] = rest[k++];
  return strip as SymbolId[];
}
