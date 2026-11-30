"use client";

import { setSettings, useSettings } from "@/hooks/useSettings";
import { playSound } from "@/hooks/useSound";

export function SoundToggle() {
  const { sound } = useSettings();
  return (
    <button
      type="button"
      onClick={() => {
        setSettings({ sound: !sound });
        if (!sound) playSound("click");
      }}
      className="rounded-md px-2 py-1 text-lg hover:bg-white/5"
      aria-label={sound ? "Sound ausschalten" : "Sound einschalten"}
      aria-pressed={sound}
      title={sound ? "Sound an" : "Sound aus"}
    >
      {sound ? "🔊" : "🔇"}
    </button>
  );
}
