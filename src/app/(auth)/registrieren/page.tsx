"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Input";
import { AuthCard } from "@/components/auth/AuthCard";
import { RecoveryCodeView } from "@/components/auth/RecoveryCodeView";
import { PASSWORD_HINT, USERNAME_HINT } from "@/lib/auth/validation";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("password2")) {
      setError("Die Passwörter stimmen nicht überein.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ recoveryCode: string }>("/api/auth/register", {
        username: f.get("username"),
        password: f.get("password"),
        inviteCode: f.get("inviteCode"),
      });
      setCode(res.recoveryCode);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "INVALID_INPUT"
          ? `Bitte Eingaben prüfen. Username: ${USERNAME_HINT} Passwort: ${PASSWORD_HINT}`
          : err instanceof ApiError
            ? err.message
            : "Registrierung fehlgeschlagen.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (code) {
    return (
      <AuthCard title="Willkommen!">
        <RecoveryCodeView
          code={code}
          doneLabel="Weiter zur Lobby"
          onDone={() => {
            router.replace("/lobby");
            router.refresh();
          }}
        />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Registrieren">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Einladungscode" name="inviteCode" required autoCapitalize="characters" autoComplete="off" />
        <Input
          label="Username"
          name="username"
          required
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]+"
          autoCapitalize="none"
          autoComplete="username"
          hint={USERNAME_HINT}
        />
        <Input
          label="Passwort"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          hint={PASSWORD_HINT}
        />
        <Input
          label="Passwort wiederholen"
          name="password2"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
        <FormError message={error} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Registrieren …" : "Konto erstellen"}
        </Button>
        <p className="text-center text-sm">
          <Link href="/login" className="text-zinc-400 hover:underline">
            Schon ein Konto? Anmelden
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
