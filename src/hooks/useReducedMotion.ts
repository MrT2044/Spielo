"use client";

import { useSettings } from "./useSettings";

/**
 * Reduzierte Animationen nur auf ausdrücklichen Wunsch (Einstellung im Spiel).
 * Bewusst NICHT automatisch über prefers-reduced-motion: Windows meldet das oft systemweit,
 * dann würden die Walzen gar nicht mehr drehen.
 */
export function useReducedMotion() {
  return useSettings().reduceMotion;
}
