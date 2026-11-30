import type { Rng } from "@/lib/rng";

/**
 * Einstieg: höchste Stufe ≤ Gewinn, Differenz wird sofort ausgezahlt.
 * null, wenn Gewinn < unterste Stufe oder bereits ≥ oberste Stufe (nichts zu klettern).
 */
export function ladderEntry(amountCents: number, steps: readonly number[]) {
  if (amountCents < steps[0] || amountCents >= steps[steps.length - 1]) return null;
  let index = 0;
  for (let i = 0; i < steps.length; i++) if (steps[i] <= amountCents) index = i;
  return { index, stepCents: steps[index], remainderCents: amountCents - steps[index] };
}

/** Erfolgswahrscheinlichkeit nach oben: aktuelle / nächste Stufe (EV-neutral). */
export function ladderProbability(index: number, steps: readonly number[]) {
  return steps[index] / steps[index + 1];
}

/** Ein Schritt nach oben. Exakte ganzzahlige Wahrscheinlichkeit steps[i] / steps[i+1]. */
export function ladderStep(index: number, steps: readonly number[], rng: Rng) {
  if (index >= steps.length - 1) throw new Error("Oberste Stufe bereits erreicht");
  const won = rng.int(steps[index + 1]) < steps[index];
  const newIndex = won ? index + 1 : -1;
  return {
    won,
    index: newIndex,
    amountCents: won ? steps[newIndex] : 0,
    top: won && newIndex === steps.length - 1,
  };
}
