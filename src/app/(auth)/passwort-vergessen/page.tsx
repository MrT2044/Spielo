"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Input";
import { AuthCard } from "@/components/auth/AuthCard";
import { RecoveryCodeView } from "@/components/auth/RecoveryCodeView";
import { PASSWORD_HINT } from "@/lib/auth/validation";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("newPassword") !== f.get("newPassword2")) {
      setError("Die Passwörter stimmen nicht überein.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ recoveryCode: string }>("/api/auth/recover", {
        username: f.get("username"),
        recoveryCode: f.get("recoveryCode"),
        newPassword: f.get("newPassword"),
      });
      setCode(res.recoveryCode);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "INVALID_INPUT"
          ? `Bitte Eingaben prüfen. ${PASSWORD_HINT}`
          : err instanceof ApiError
            ? err.message
            : "Zurücksetzen fehlgeschlagen.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (code) {
    return (
      <AuthCard title="Passwort geändert">
        <p className="mb-4 text-sm text-emerald-300">
          Dein Passwort wurde geändert und alle Geräte wurden abgemeldet. Dein alter Recovery-Code ist ab sofort
          ungültig – hier ist dein neuer:
        </p>
        <RecoveryCodeView code={code} doneLabel="Zur Anmeldung" onDone={() => router.replace("/login")} />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Passwort vergessen">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Username" name="username" required autoCapitalize="none" autoComplete="username" />
        <Input
          label="Recovery-Code"
          name="recoveryCode"
          required
          placeholder="XXXX-XXXX-XXXX-XXXX"
          autoCapitalize="characters"
          autoComplete="off"
          className="font-mono"
        />
        <Input
          label="Neues Passwort"
          name="newPassword"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          hint={PASSWORD_HINT}
        />
        <Input
          label="Neues Passwort wiederholen"
          name="newPassword2"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
        <FormError message={error} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Prüfe …" : "Passwort zurücksetzen"}
        </Button>
        <p className="text-center text-sm">
          <Link href="/login" className="text-zinc-400 hover:underline">
            Zurück zur Anmeldung
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
