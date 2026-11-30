"use client";

import { useCallback } from "react";
import { getSettings } from "./useSettings";

/** Alle Sounds werden per Web Audio API synthetisiert – keine Audiodateien. */
export type SoundName =
  | "tick"
  | "stop"
  | "win"
  | "count"
  | "bigwin"
  | "ladder"
  | "card"
  | "lose"
  | "fanfare"
  | "click"
  | "ball";

let ctx: AudioContext | null = null;
function audio() {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  a: AudioContext,
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType = "square",
  vol = 0.08,
  slideTo?: number,
) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(a.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
}

function noise(a: AudioContext, start: number, dur: number, vol = 0.1) {
  const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  const g = a.createGain();
  g.gain.value = vol;
  src.buffer = buf;
  src.connect(g).connect(a.destination);
  src.start(start);
}

export function playSound(name: SoundName) {
  if (!getSettings().sound) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  switch (name) {
    case "tick":
      tone(a, 1800, t, 0.02, "square", 0.02);
      break;
    case "click":
      tone(a, 900, t, 0.04, "triangle", 0.05);
      break;
    case "stop":
      noise(a, t, 0.05, 0.15);
      tone(a, 140, t, 0.08, "sine", 0.15);
      break;
    case "count":
      tone(a, 1320, t, 0.03, "square", 0.03);
      break;
    case "win":
      [660, 880, 1320].forEach((f, i) => tone(a, f, t + i * 0.07, 0.12, "square", 0.05));
      break;
    case "bigwin":
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(a, f, t + i * 0.1, 0.18, "square", 0.06));
      break;
    case "fanfare":
      [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(a, f, t + i * 0.12, 0.2, "sawtooth", 0.04));
      break;
    case "ladder":
      tone(a, 700, t, 0.05, "square", 0.04);
      break;
    case "card":
      noise(a, t, 0.08, 0.08);
      tone(a, 500, t + 0.02, 0.1, "triangle", 0.05, 900);
      break;
    case "lose":
      tone(a, 400, t, 0.4, "sawtooth", 0.05, 120);
      break;
    case "ball":
      tone(a, 2400, t, 0.015, "sine", 0.04);
      break;
  }
}

export function useSound() {
  return useCallback((name: SoundName) => playSound(name), []);
}
