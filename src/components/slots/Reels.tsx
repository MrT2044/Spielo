"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { SymbolIcon } from "@/components/symbols";
import { playSound } from "@/hooks/useSound";
import type { Grid } from "@/games/slots/types";

const LOOP = 8; // Füll-Symbole im Endlos-Bereich (eine "Runde")

export type ReelsHandle = {
  /** Startet das Drehen sofort (vor der Server-Antwort). */
  start: () => void;
  /**
   * Stoppt mit dem Server-Grid. Walze r stoppt nach (minRounds + r + extra[r]) Runden.
   * Resolved, wenn alle Walzen stehen.
   */
  stop: (grid: Grid, extra?: number[]) => Promise<void>;
  /** Setzt Grid sofort (ohne Animation). */
  set: (grid: Grid) => void;
};

type ReelState = { pos: number; phase: "idle" | "loop" | "stopping"; stopRound: number; from: number; t0: number; dur: number };

function filler(symbols: string[]) {
  return Array.from({ length: LOOP }, () => symbols[Math.floor(Math.random() * symbols.length)]);
}

// Abbremsen mit leichtem Überschwingen ("Nachfeder")
function easeOutBack(t: number) {
  const c1 = 0.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function Reels({
  initial,
  symbols,
  highlight,
  dim,
  turbo,
  reducedMotion,
  overlay,
  cellBg = "from-zinc-300 via-white to-zinc-300",
  ref,
}: {
  initial: Grid;
  symbols: string[];
  /** Sichtbare Gewinn-Positionen "reel-row" */
  highlight?: Set<string>;
  dim?: boolean;
  turbo: boolean;
  reducedMotion: boolean;
  /** Zusätzliche Ebene über einzelnen Walzen (z. B. expandiertes Wild) */
  overlay?: (reel: number) => ReactNode;
  /** Tailwind-Verlauf für den Walzenhintergrund */
  cellBg?: string;
  ref?: Ref<ReelsHandle>;
}) {
  // Streifen je Walze (oben → unten): Ziel(3) · Loop(LOOP) · Loop[0..2] · Vorher(3)
  // Initial deterministisch (SSR-Hydration), zufällige Füllung erst beim Drehen
  const [cols, setCols] = useState(() =>
    initial.map((col, r) => ({
      target: col,
      loop: Array.from({ length: LOOP }, (_, i) => symbols[(i * 3 + r) % symbols.length]),
      prev: col,
    })),
  );
  const stripRefs = useRef<(HTMLDivElement | null)[]>([]);
  const states = useRef<ReelState[]>(initial.map(() => ({ pos: 0, phase: "idle", stopRound: 0, from: 0, t0: 0, dur: 0 })));
  const round = useRef(0);
  const raf = useRef<number | null>(null);
  const resolveStop = useRef<(() => void) | null>(null);
  const turboRef = useRef(turbo);
  useEffect(() => {
    turboRef.current = turbo;
  }, [turbo]);
  const total = LOOP + 9;

  function apply(r: number) {
    const el = stripRefs.current[r];
    if (el) el.style.transform = `translateY(${(-states.current[r].pos * 100) / total}%)`;
  }

  function frame(now: number, last: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    const speed = turboRef.current ? 64 : 40; // Zellen/s
    let active = false;
    let wrapped = false;
    states.current.forEach((s, r) => {
      if (s.phase === "loop") {
        active = true;
        s.pos -= speed * dt;
        if (s.pos < 3) {
          s.pos += LOOP;
          wrapped = true;
          if (s.stopRound && round.current + 1 >= s.stopRound) {
            s.phase = "stopping";
            s.from = s.pos;
            s.t0 = now;
            s.dur = ((3 * s.from) / speed) * 1000;
          }
        }
      } else if (s.phase === "stopping") {
        active = true;
        const t = Math.min(1, (now - s.t0) / s.dur);
        s.pos = s.from * (1 - easeOutBack(t));
        if (t >= 1) {
          s.pos = 0;
          s.phase = "idle";
          playSound("stop");
        }
      }
      apply(r);
    });
    if (wrapped) {
      round.current += 1;
      playSound("tick");
    }
    if (active) {
      raf.current = requestAnimationFrame((n) => frame(n, now));
    } else {
      raf.current = null;
      resolveStop.current?.();
      resolveStop.current = null;
    }
  }

  function run() {
    if (raf.current === null) {
      const now = performance.now();
      raf.current = requestAnimationFrame((n) => frame(n, now));
    }
  }

  useImperativeHandle(ref, () => ({
    start() {
      if (reducedMotion) return;
      setCols((cs) => cs.map((c) => ({ target: c.target, loop: filler(symbols), prev: c.target })));
      round.current = 0;
      states.current.forEach((s) => {
        s.pos = LOOP + 6;
        s.phase = "loop";
        s.stopRound = 0;
      });
      run();
    },
    stop(grid, extra = [0, 0, 0, 0, 0]) {
      setCols((cs) => cs.map((c, r) => ({ ...c, target: grid[r] })));
      if (reducedMotion) {
        states.current.forEach((s, r) => {
          s.pos = 0;
          s.phase = "idle";
          apply(r);
        });
        return Promise.resolve();
      }
      const minRounds = turboRef.current ? 1 : 2;
      let acc = 0;
      return new Promise<void>((resolve) => {
        resolveStop.current = resolve;
        states.current.forEach((s, r) => {
          if (s.phase === "idle") {
            s.pos = LOOP + 3;
            s.phase = "loop";
          }
          acc += extra[r] ?? 0;
          s.stopRound = round.current + minRounds + r + acc;
        });
        run();
      });
    },
    set(grid) {
      setCols((cs) => cs.map((c, r) => ({ ...c, target: grid[r], prev: grid[r] })));
      states.current.forEach((s, r) => {
        s.pos = 0;
        s.phase = "idle";
        apply(r);
      });
    },
  }));

  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    },
    [],
  );

  return (
    <div
      className="relative grid grid-cols-5 gap-[3px] overflow-hidden rounded-lg bg-zinc-800 p-[3px]"
      style={{ aspectRatio: "5 / 3" }}
    >
      {cols.map((c, r) => {
        const cells = [...c.target, ...c.loop, ...c.loop.slice(0, 3), ...c.prev];
        return (
          <div key={r} className={`relative overflow-hidden rounded-[6px] bg-gradient-to-b ${cellBg}`}>
            <div
              ref={(el) => void (stripRefs.current[r] = el)}
              className="absolute inset-x-0 top-0 will-change-transform"
              style={{ height: `${(total / 3) * 100}%` }}
            >
              {cells.map((sym, i) => {
                const isTarget = i < 3;
                const hl = isTarget && highlight?.has(`${r}-${i}`);
                return (
                  <div key={i} className="relative" style={{ height: `${100 / total}%` }}>
                    <div
                      className={`absolute inset-[7%] transition-opacity duration-300 ${hl ? "animate-winpulse" : ""} ${dim && isTarget && !hl ? "opacity-30" : ""}`}
                    >
                      <SymbolIcon id={sym} />
                    </div>
                  </div>
                );
              })}
            </div>
            {overlay?.(r)}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.5),rgba(0,0,0,0)_20%,rgba(0,0,0,0)_80%,rgba(0,0,0,0.5))]" />
          </div>
        );
      })}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.14),rgba(255,255,255,0)_40%)]" />
    </div>
  );
}
