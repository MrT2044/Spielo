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
  | "chip"
  | "winSmall"
  | "winMid"
  | "winBig"
  | "coins"
  | "wildLand"
  | "western"
  | "gong"
  | "scatter"
  | "lineDing"
  | "ladderSoft";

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

/** Gezupfte Saite (Karplus-Strong) – Western-Gitarre. */
function pluck(e: Engine, freq: number, t: number, vol = 0.22, dur = 1.4, pan = 0) {
  const sr = e.ctx.sampleRate;
  const len = Math.floor(sr * dur);
  const buf = e.ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const period = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const next = (idx + 1) % period;
    const v = 0.996 * 0.5 * (ring[idx] + ring[next]);
    d[i] = ring[idx];
    ring[idx] = v;
    idx = next;
  }
  const src = e.ctx.createBufferSource();
  src.buffer = buf;
  const body = e.ctx.createBiquadFilter(); // Gitarrenkorpus
  body.type = "peaking";
  body.frequency.value = 220;
  body.gain.value = 6;
  const g = e.ctx.createGain();
  g.gain.value = vol;
  src.connect(body).connect(g).connect(out(e, pan));
  src.start(t);
}

/** Peitschenknall. */
function whip(e: Engine, t: number) {
  const src = e.ctx.createBufferSource();
  src.buffer = e.noise;
  const f = e.ctx.createBiquadFilter();
  f.type = "highpass";
  f.frequency.setValueAtTime(800, t);
  f.frequency.exponentialRampToValueAtTime(6000, t + 0.05);
  const g = env(e, t, 0.001, 0.7, 0.12);
  src.connect(f).connect(g).connect(e.bus);
  src.start(t, Math.random());
  src.stop(t + 0.2);
}

/** Pfeifen mit Vibrato (Western-Melodie). */
function whistle(e: Engine, notes: [number, number, number][], vol = 0.07) {
  // notes: [freq, startTime, dur]
  for (const [f, t, dur] of notes) {
    const o = e.ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f * 0.97, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    const vib = e.ctx.createOscillator();
    vib.frequency.value = 6;
    const vibG = e.ctx.createGain();
    vibG.gain.value = f * 0.012;
    vib.connect(vibG).connect(o.frequency);
    const g = env(e, t, 0.04, vol, dur);
    o.connect(g).connect(e.bus);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.1);
    vib.stop(t + dur + 0.1);
  }
}

/** Querschläger "piuuu". */
function ricochet(e: Engine, t: number, pan = 0) {
  const o = e.ctx.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(3200, t);
  o.frequency.exponentialRampToValueAtTime(700, t + 0.45);
  const g = env(e, t, 0.005, 0.08, 0.45);
  o.connect(g).connect(out(e, pan));
  o.start(t);
  o.stop(t + 0.5);
}

/** Münzregen: viele kleine Glöckchen. */
function coinShower(e: Engine, t: number, count: number, spread: number) {
  for (let i = 0; i < count; i++) {
    const at = t + Math.random() * spread;
    bell(e, 1800 + Math.random() * 2200, at, 0.035 + Math.random() * 0.03, 0.25, out(e, Math.random() * 1.6 - 0.8));
  }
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
    case "ladderSoft":
      relay(e, t, 0.1);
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
    case "winSmall":
      [1047, 1319, 1568].forEach((f, i) => bell(e, f, t + i * 0.06, 0.08, 0.45));
      coinShower(e, t + 0.15, 5, 0.3);
      break;
    case "winMid":
      [784, 988, 1175, 1568, 1976].forEach((f, i) => bell(e, f, t + i * 0.07, 0.09, 0.55));
      [392, 494, 587].forEach((f) => tone(e, f, t + 0.35, 0.5, "sawtooth", 0.025));
      coinShower(e, t + 0.2, 14, 0.8);
      break;
    case "winBig": {
      // Bläser-Akkorde + Glocken + Münzregen
      const chords = [
        [262, 330, 392],
        [294, 370, 440],
        [330, 415, 494],
        [392, 494, 587, 784],
      ];
      chords.forEach((ch, i) =>
        ch.forEach((f) => {
          tone(e, f, t + i * 0.22, i === 3 ? 1.1 : 0.2, "sawtooth", 0.03);
          tone(e, f * 2, t + i * 0.22, i === 3 ? 1.1 : 0.2, "square", 0.012);
        }),
      );
      [1568, 1976, 2349, 3136].forEach((f, i) => bell(e, f, t + 0.66 + i * 0.08, 0.08, 0.8));
      coinShower(e, t + 0.4, 30, 1.8);
      break;
    }
    case "coins":
      coinShower(e, t, 12, 0.6);
      break;
    case "lineDing":
      bell(e, 1568 * pitch, t, 0.05, 0.35);
      break;
    case "scatter":
      bell(e, 1760, t, 0.1, 0.9);
      bell(e, 2637, t + 0.05, 0.06, 0.9);
      tone(e, 880, t, 0.5, "sine", 0.05, 1760);
      break;
    case "gong":
      bell(e, 98, t, 0.25, 2.5);
      bell(e, 196, t + 0.01, 0.1, 2);
      coinShower(e, t + 0.1, 6, 1.2);
      break;
    case "wildLand":
      whip(e, t);
      ricochet(e, t + 0.08, opts.pan ?? 0);
      break;
    case "western": {
      // eigene kleine Western-Phrase: Peitsche, Gitarren-Arpeggio in e-Moll, Pfiff
      whip(e, t);
      const g = [164.8, 246.9, 329.6, 293.7, 246.9, 329.6];
      g.forEach((f, i) => pluck(e, f, t + 0.1 + i * 0.11, 0.22, 1.4, i % 2 ? 0.3 : -0.3));
      pluck(e, 82.4, t + 0.1, 0.25, 1.8);
      whistle(e, [
        [659, t + 0.25, 0.25],
        [988, t + 0.5, 0.35],
        [880, t + 0.88, 0.18],
        [988, t + 1.08, 0.6],
      ]);
      break;
    }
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
