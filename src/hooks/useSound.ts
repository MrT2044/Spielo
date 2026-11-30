"use client";

import { useCallback } from "react";
import { getSettings } from "./useSettings";

/**
 * Alle Sounds werden per Web Audio API synthetisiert – keine Audiodateien.
 * Signalweg: Quelle → (Panner) → Bus → Kompressor → Ausgang, parallel ein kurzer Raumhall.
 */
export type SoundName =
  | "start"
  | "tick"
  | "stop"
  | "win"
  | "count"
  | "bigwin"
  | "ladder"
  | "ladderWin"
  | "card"
  | "lose"
  | "fanfare"
  | "click"
  | "collect"
  | "ball"
  | "chip";

type Engine = { ctx: AudioContext; bus: GainNode; noise: AudioBuffer };
let engine: Engine | null = null;

function makeImpulse(ctx: AudioContext, seconds: number, decay: number) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function getEngine(): Engine | null {
  if (typeof window === "undefined") return null;
  try {
    if (!engine) {
      const ctx = new AudioContext();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = 0.9;
      comp.connect(master).connect(ctx.destination);
      const bus = ctx.createGain();
      bus.connect(comp);
      // kleiner Raum (Spielhalle)
      const verb = ctx.createConvolver();
      verb.buffer = makeImpulse(ctx, 0.9, 3);
      const verbGain = ctx.createGain();
      verbGain.gain.value = 0.16;
      bus.connect(verb).connect(verbGain).connect(comp);
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const nd = noise.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      engine = { ctx, bus, noise };
    }
    if (engine.ctx.state === "suspended") void engine.ctx.resume();
    return engine;
  } catch {
    return null;
  }
}

function out(e: Engine, pan = 0) {
  if (!pan) return e.bus as AudioNode;
  const p = e.ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(e.bus);
  return p as AudioNode;
}

function env(e: Engine, t: number, attack: number, peak: number, decay: number) {
  const g = e.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}

/** Glocke per FM-Synthese (metallisch, wie Automaten-Glocken). */
function bell(e: Engine, freq: number, t: number, vol = 0.12, dur = 0.6, dest?: AudioNode) {
  const car = e.ctx.createOscillator();
  const mod = e.ctx.createOscillator();
  const modGain = e.ctx.createGain();
  car.frequency.value = freq;
  mod.frequency.value = freq * 3.5;
  modGain.gain.setValueAtTime(freq * 2.2, t);
  modGain.gain.exponentialRampToValueAtTime(freq * 0.1, t + dur);
  mod.connect(modGain).connect(car.frequency);
  const g = env(e, t, 0.003, vol, dur);
  car.connect(g).connect(dest ?? e.bus);
  car.start(t);
  mod.start(t);
  car.stop(t + dur + 0.05);
  mod.stop(t + dur + 0.05);
}

function tone(e: Engine, freq: number, t: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, dest?: AudioNode) {
  const o = e.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = env(e, t, 0.004, vol, dur);
  o.connect(g).connect(dest ?? e.bus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noiseBurst(e: Engine, t: number, dur: number, vol: number, filter: BiquadFilterType, freq: number, q = 1, dest?: AudioNode) {
  const src = e.ctx.createBufferSource();
  src.buffer = e.noise;
  const f = e.ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = env(e, t, 0.002, vol, dur);
  src.connect(f).connect(g).connect(dest ?? e.bus);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

/** Mechanischer Walzen-Stopp: dumpfer Schlag + Klick. */
function reelStop(e: Engine, t: number, pan: number) {
  const d = out(e, pan);
  tone(e, 95, t, 0.16, "sine", 0.45, 48, d);
  noiseBurst(e, t, 0.04, 0.35, "highpass", 2500, 0.7, d);
  noiseBurst(e, t + 0.005, 0.08, 0.2, "bandpass", 700, 2, d);
}

/** Relais-Klick (Leiter-Lämpchen). */
function relay(e: Engine, t: number, vol = 0.25) {
  noiseBurst(e, t, 0.018, vol, "bandpass", 3200, 3);
  tone(e, 1900, t, 0.02, "square", vol * 0.12);
}

export function playSound(name: SoundName, opts: { pan?: number; pitch?: number } = {}) {
  if (!getSettings().sound) return;
  const e = getEngine();
  if (!e) return;
  const t = e.ctx.currentTime + 0.005;
  const pitch = opts.pitch ?? 1;
  switch (name) {
    case "start":
      noiseBurst(e, t, 0.07, 0.3, "bandpass", 900, 1.5);
      tone(e, 160, t, 0.1, "triangle", 0.2, 120);
      break;
    case "click":
      noiseBurst(e, t, 0.025, 0.3, "highpass", 3000, 0.8);
      tone(e, 600, t, 0.03, "triangle", 0.08);
      break;
    case "tick":
      noiseBurst(e, t, 0.012, 0.08, "highpass", 4000);
      break;
    case "stop":
      reelStop(e, t, opts.pan ?? 0);
      break;
    case "count":
      bell(e, 1320 * pitch, t, 0.05, 0.18);
      break;
    case "win":
      [784, 988, 1175, 1568].forEach((f, i) => bell(e, f, t + i * 0.07, 0.09, 0.5));
      break;
    case "collect":
      [1568, 1319, 1568, 2093].forEach((f, i) => bell(e, f, t + i * 0.06, 0.07, 0.35));
      noiseBurst(e, t, 0.3, 0.05, "highpass", 6000);
      break;
    case "bigwin":
      for (let i = 0; i < 12; i++) bell(e, [523, 659, 784, 1047][i % 4] * (i >= 8 ? 2 : 1), t + i * 0.09, 0.1, 0.7);
      tone(e, 130, t, 1.2, "sawtooth", 0.05, 260);
      break;
    case "fanfare":
      [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => {
        tone(e, f, t + i * 0.13, 0.22, "sawtooth", 0.035);
        bell(e, f * 2, t + i * 0.13, 0.05, 0.3);
      });
      break;
    case "ladder":
      relay(e, t);
      break;
    case "ladderWin":
      relay(e, t, 0.35);
      [880, 1175, 1760].forEach((f, i) => bell(e, f, t + 0.03 + i * 0.06, 0.08, 0.4));
      break;
    case "card":
      noiseBurst(e, t, 0.12, 0.25, "bandpass", 1800, 0.8);
      noiseBurst(e, t + 0.08, 0.03, 0.3, "highpass", 3500);
      break;
    case "lose": {
      const o = e.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(330, t);
      o.frequency.exponentialRampToValueAtTime(110, t + 0.6);
      const f = e.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(2000, t);
      f.frequency.exponentialRampToValueAtTime(300, t + 0.6);
      const g = env(e, t, 0.01, 0.12, 0.6);
      o.connect(f).connect(g).connect(e.bus);
      o.start(t);
      o.stop(t + 0.7);
      break;
    }
    case "ball":
      tone(e, 2600 + Math.random() * 600, t, 0.012, "sine", 0.06);
      noiseBurst(e, t, 0.01, 0.05, "highpass", 5000);
      break;
    case "chip":
      tone(e, 2200, t, 0.03, "sine", 0.08);
      noiseBurst(e, t, 0.03, 0.12, "bandpass", 4200, 2);
      break;
  }
}

/** Dauer-Sounds. Rückgabe: Funktion zum Beenden (mit kurzem Ausblenden). */
export function startLoop(name: "reels" | "rouletteBall"): () => void {
  if (!getSettings().sound) return () => {};
  const e = getEngine();
  if (!e) return () => {};
  const t = e.ctx.currentTime;
  const master = e.ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(1, t + 0.15);
  master.connect(e.bus);
  const nodes: AudioScheduledSourceNode[] = [];

  if (name === "reels") {
    // mechanisches Surren: gefiltertes Rauschen, amplitudenmoduliert (Walzen-Rattern)
    const src = e.ctx.createBufferSource();
    src.buffer = e.noise;
    src.loop = true;
    const bp = e.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 520;
    bp.Q.value = 0.9;
    const am = e.ctx.createGain();
    am.gain.value = 0.06;
    const lfo = e.ctx.createOscillator();
    lfo.frequency.value = 22;
    const lfoGain = e.ctx.createGain();
    lfoGain.gain.value = 0.04;
    lfo.connect(lfoGain).connect(am.gain);
    src.connect(bp).connect(am).connect(master);
    // leiser Motorbrumm
    const hum = e.ctx.createOscillator();
    hum.type = "triangle";
    hum.frequency.value = 58;
    const humGain = e.ctx.createGain();
    humGain.gain.value = 0.05;
    hum.connect(humGain).connect(master);
    [src, lfo, hum].forEach((n) => n.start());
    nodes.push(src, lfo, hum);
  } else {
    // rollende Kugel
    const src = e.ctx.createBufferSource();
    src.buffer = e.noise;
    src.loop = true;
    const bp = e.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2400;
    bp.Q.value = 2;
    const g = e.ctx.createGain();
    g.gain.value = 0.07;
    src.connect(bp).connect(g).connect(master);
    bp.frequency.exponentialRampToValueAtTime(900, t + 4);
    src.start();
    nodes.push(src);
  }

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    const now = e.ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    nodes.forEach((n) => n.stop(now + 0.15));
  };
}

export function useSound() {
  return useCallback((name: SoundName) => playSound(name), []);
}
