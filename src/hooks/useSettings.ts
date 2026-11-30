"use client";

import { useSyncExternalStore } from "react";

/** Lokale Einstellungen (Sound, Turbo) in localStorage – in try/catch, weil Storage fehlen/werfen kann. */
export type Settings = { sound: boolean; turbo: boolean; reduceMotion: boolean };
const KEY = "casino-settings";
const DEFAULTS: Settings = { sound: true, turbo: false, reduceMotion: false };

let current: Settings | null = null;
const listeners = new Set<() => void>();

function load(): Settings {
  if (current) return current;
  try {
    const raw = localStorage.getItem(KEY);
    current = raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
  } catch {
    current = DEFAULTS;
  }
  return current!;
}

export function getSettings() {
  return typeof window === "undefined" ? DEFAULTS : load();
}

export function setSettings(patch: Partial<Settings>) {
  current = { ...load(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {}
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSettings,
    () => DEFAULTS,
  );
}
