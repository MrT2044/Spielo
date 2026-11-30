"use client";

import { useCallback, useRef, useState } from "react";
import { playSound } from "./useSound";

/** Zählt eine Anzeige animiert hoch (Gewinn-Zählen). */
export function useCountUp(initial = 0) {
  const [value, setValue] = useState(initial);
  const raf = useRef<number | null>(null);
  const current = useRef(initial);

  const set = useCallback((v: number) => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    current.current = v;
    setValue(v);
  }, []);

  const countTo = useCallback((target: number, ms: number, sound = true) => {
    if (raf.current) cancelAnimationFrame(raf.current);
    const from = current.current;
    if (ms <= 0 || target === from) {
      set(target);
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      const t0 = performance.now();
      let lastTick = 0;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ms);
        const v = Math.round(from + (target - from) * t);
        current.current = v;
        setValue(v);
        if (sound && now - lastTick > 85) {
          playSound("count", { pitch: 1 + t * 0.6 });
          lastTick = now;
        }
        if (t < 1) raf.current = requestAnimationFrame(step);
        else {
          raf.current = null;
          resolve();
        }
      };
      raf.current = requestAnimationFrame(step);
    });
  }, [set]);

  return { value, set, countTo };
}
