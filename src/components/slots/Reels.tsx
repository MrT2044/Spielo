"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { SymbolIcon } from "@/components/symbols";
import { playSound, startLoop } from "@/hooks/useSound";
import type { Grid } from "@/games/slots/types";

const LOOP = 10; // Füll-Symbole im Endlos-Bereich
const OVERSHOOT = 0.2; // Walze läuft beim Stopp leicht über das Ziel hinaus und federt zurück

export type ReelsHandle = {
  /** Startet das Drehen sofort (vor der Server-Antwort). */
  start: () => void;
  /**
   * Stoppt mit dem Server-Grid. Walze r stoppt nach Walze r-1; extraMs[r] verlängert ab Walze r (Spannungs-Stopp).
   * Resolved, wenn alle Walzen stehen.
   */
  stop: (grid: Grid, extraMs?: number[]) => Promise<void>;
  /** Setzt Grid sofort (ohne Animation). */
  set: (grid: Grid) => void;
};

type Phase = "idle" | "windup" | "loop" | "stopping" | "bounce";
type ReelState = { pos: number; phase: Phase; t0: number; vel: number; base: number; stopAt: number; arrival: number };

function filler(symbols: string[]) {
  return Array.from({ length: LOOP }, () => symbols[Math.floor(Math.random() * symbols.length)]);
}

/**
 * Walzen mit realistischem Lauf: kurzer Anlauf-Ruck nach oben, Beschleunigung, konstanter Lauf mit Bewegungsunschärfe,
 * Stopp in fester Reihenfolge mit Überschwingen und Nachfedern.
 * Streifen je Walze (oben → unten): Füller · Ziel(3) · Loop(LOOP) · Loop[0..2] · Vorher(3).
 * `pos` = logischer Index der obersten sichtbaren Zelle (Ziel beginnt bei 0).
 */
export function Reels({
  initial,
  symbols,
  highlight,
  dim,
  turbo,
  overlay,
  cellBg = "from-zinc-300 via-white to-zinc-300",
  onReelStop,
  ref,
}: {
  initial: Grid;
  symbols: string[];
  highlight?: Set<string>;
  dim?: boolean;
  turbo: boolean;
  overlay?: (reel: number) => ReactNode;
  cellBg?: string;
  /** Wird aufgerufen, sobald Walze r einrastet (für Scatter-/Wild-Sounds). */
  onReelStop?: (reel: number) => void;
  ref?: Ref<ReelsHandle>;
}) {
  // Initial deterministisch (SSR-Hydration), zufällige Füllung erst beim Drehen
  const [cols, setCols] = useState(() =>
    initial.map((col, r) => ({
      target: col,
      loop: Array.from({ length: LOOP }, (_, i) => symbols[(i * 3 + r) % symbols.length]),
      prev: col,
    })),
  );
  const stripRefs = useRef<(HTMLDivElement | null)[]>([]);
  const states = useRef<ReelState[]>(initial.map(() => ({ pos: 0, phase: "idle", t0: 0, vel: 0, base: 0, stopAt: 0, arrival: 0 })));
  const raf = useRef<number | null>(null);
  const resolveStop = useRef<(() => void) | null>(null);
  const loopSound = useRef<(() => void) | null>(null);
  const spinStart = useRef(0);
  const turboRef = useRef(turbo);
  const onStopRef = useRef(onReelStop);
  useEffect(() => {
    turboRef.current = turbo;
    onStopRef.current = onReelStop;
  }, [turbo, onReelStop]);
  const total = LOOP + 10;

  function apply(r: number) {
    const el = stripRefs.current[r];
    if (el) el.style.transform = `translate3d(0, ${(-(states.current[r].pos + 1) * 100) / total}%, 0)`;
  }

  function frame(now: number, last: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    const vmax = turboRef.current ? 42 : 26; // Zellen pro Sekunde
    const gap = turboRef.current ? 80 : 140; // min. Abstand zwischen zwei Walzenstopps
    let active = false;

    states.current.forEach((s, r) => {
      switch (s.phase) {
        case "windup": {
          active = true;
          const t = (now - s.t0) / 110;
          if (t < 0) {
            s.pos = s.base;
          } else if (t < 1) {
            s.pos = s.base + 0.3 * Math.sin(t * Math.PI * 0.5); // kurzer Ruck nach oben
          } else {
            s.pos = s.base + 0.3;
            s.phase = "loop";
            s.vel = 0;
          }
          break;
        }
        case "loop": {
          active = true;
          s.vel = Math.min(vmax, s.vel + (vmax / 0.22) * dt);
          s.pos -= s.vel * dt;
          while (s.pos < 3) s.pos += LOOP;
          if (s.stopAt && now >= s.stopAt && s.vel >= vmax * 0.95) {
            const arrival = now + ((s.pos + OVERSHOOT) / s.vel) * 1000;
            const prev = r > 0 ? states.current[r - 1] : null;
            // feste Reihenfolge: erst wenn die linke Walze schon abbremst, und mit Mindestabstand
            if (!prev || (prev.arrival > 0 && arrival >= prev.arrival + gap)) {
              s.phase = "stopping";
              s.arrival = arrival;
            }
          }
          break;
        }
        case "stopping": {
          active = true;
          s.pos -= s.vel * dt;
          if (s.pos <= -OVERSHOOT) {
            s.pos = -OVERSHOOT;
            s.phase = "bounce";
            s.t0 = now;
            playSound("stop", { pan: (r - 2) * 0.35 });
            onStopRef.current?.(r);
          }
          break;
        }
        case "bounce": {
          active = true;
          const t = Math.min(1, (now - s.t0) / 260);
          s.pos = -OVERSHOOT * Math.cos(t * Math.PI * 1.5) * (1 - t) * (1 - t);
          if (t >= 1) {
            s.pos = 0;
            s.phase = "idle";
          }
          break;
        }
      }
      apply(r);
    });

    if (active) {
      raf.current = requestAnimationFrame((n) => frame(n, now));
    } else {
      raf.current = null;
      loopSound.current?.();
      loopSound.current = null;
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
      setCols((cs) => cs.map((c) => ({ target: c.target, loop: filler(symbols), prev: c.target })));
      const now = performance.now();
      spinStart.current = now;
      states.current.forEach((s, r) => {
        s.base = 3 + LOOP + 3; // "Vorher"-Symbole sichtbar
        s.pos = s.base;
        s.phase = "windup";
        s.t0 = now + r * (turboRef.current ? 25 : 55); // leicht versetzter Anlauf
        s.stopAt = 0;
        s.arrival = 0;
      });
      loopSound.current?.();
      loopSound.current = startLoop("reels");
      playSound("start");
      run();
    },
    stop(grid, extraMs = [0, 0, 0, 0, 0]) {
      setCols((cs) => cs.map((c, r) => ({ ...c, target: grid[r] })));
      const now = performance.now();
      const minSpin = turboRef.current ? 320 : 600;
      const gap = turboRef.current ? 100 : 170;
      let t = Math.max(now + 120, spinStart.current + minSpin);
      let acc = 0;
      return new Promise<void>((resolve) => {
        resolveStop.current = resolve;
        states.current.forEach((s, r) => {
          if (s.phase === "idle") {
            // Stopp ohne vorheriges start(): kurz anlaufen lassen
            s.pos = 3 + LOOP;
            s.phase = "loop";
            s.vel = 0;
            s.arrival = 0;
          }
          acc += extraMs[r] ?? 0;
          s.stopAt = t + acc;
          t += gap;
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
      loopSound.current?.();
    },
    [],
  );

  return (
    <div
      className="relative grid grid-cols-5 gap-[3px] overflow-hidden rounded-lg bg-gradient-to-b from-zinc-900 via-zinc-700 to-zinc-900 p-[3px] shadow-[inset_0_0_12px_rgba(0,0,0,0.9)]"
      style={{ aspectRatio: "5 / 3" }}
    >
      {/* vertikale Bewegungsunschärfe (nur auf Füll-Symbolen → keine Kosten pro Frame) */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="reel-vblur" x="-5%" y="-30%" width="110%" height="160%">
          <feGaussianBlur stdDeviation="0 5" />
        </filter>
      </svg>
      {cols.map((c, r) => {
        const cells = [c.loop[LOOP - 1], ...c.target, ...c.loop, ...c.loop.slice(0, 3), ...c.prev];
        return (
          <div key={r} className={`relative overflow-hidden rounded-[6px] bg-gradient-to-b ${cellBg}`}>
            <div
              ref={(el) => void (stripRefs.current[r] = el)}
              className="absolute inset-x-0 top-0 will-change-transform"
              style={{ height: `${(total / 3) * 100}%`, transform: `translate3d(0, ${(-100 * 1) / total}%, 0)` }}
            >
              {cells.map((sym, i) => {
                const logical = i - 1;
                const isTarget = logical >= 0 && logical < 3;
                const isFiller = i === 0 || (logical >= 3 && logical < 3 + LOOP + 3);
                const hl = isTarget && highlight?.has(`${r}-${logical}`);
                return (
                  <div key={i} className="relative" style={{ height: `${100 / total}%` }}>
                    <div
                      className={`absolute inset-[6%] transition-opacity duration-300 ${hl ? "animate-winpulse" : ""} ${dim && isTarget && !hl ? "opacity-30" : ""}`}
                      style={isFiller ? { filter: "url(#reel-vblur) brightness(0.92)" } : { filter: "drop-shadow(0 3px 2px rgba(0,0,0,0.35))" }}
                    >
                      <SymbolIcon id={sym} />
                    </div>
                  </div>
                );
              })}
            </div>
            {overlay?.(r)}
            {/* Zylinder-Schattierung: oben/unten dunkler, Mitte heller */}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.65),rgba(0,0,0,0.08)_18%,rgba(255,255,255,0.06)_50%,rgba(0,0,0,0.08)_82%,rgba(0,0,0,0.65))]" />
          </div>
        );
      })}
      {/* Glas-Glanz */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,rgba(255,255,255,0.16),rgba(255,255,255,0.02)_35%,rgba(255,255,255,0)_60%,rgba(255,255,255,0.05))]" />
    </div>
  );
}
