"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

/** Zeigt den Recovery-Code genau einmal an. Weiter erst nach Bestätigung. */
export function RecoveryCodeView({
  code,
  onDone,
  doneLabel,
}: {
  code: string;
  onDone: () => void;
  doneLabel: string;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-300">
        Das ist dein <strong>Recovery-Code</strong>. Damit kannst du dein Passwort zurücksetzen, falls du es
        vergisst. Er wird <strong>nur jetzt</strong> angezeigt.
      </p>
      <div className="select-all rounded-xl border border-amber-500/50 bg-black px-3 py-4 text-center font-mono text-xl font-bold tracking-wider text-amber-300 sm:text-2xl">
        {code}
      </div>
      <Button type="button" variant="secondary" className="w-full" onClick={copy}>
        {copied ? "Kopiert ✓" : "Kopieren"}
      </Button>
      <label className="flex items-start gap-2 text-sm text-zinc-300">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-amber-400"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        Ich habe den Code sicher notiert.
      </label>
      <Button type="button" className="w-full" disabled={!confirmed} onClick={onDone}>
        {doneLabel}
      </Button>
    </div>
  );
}
