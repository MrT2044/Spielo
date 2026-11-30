"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Input";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/login", { username: f.get("username"), password: f.get("password") });
      router.replace("/lobby");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Anmeldung fehlgeschlagen.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Input label="Username" name="username" autoComplete="username" required autoCapitalize="none" />
      <Input label="Passwort" name="password" type="password" autoComplete="current-password" required />
      <FormError message={error} />
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Anmelden …" : "Anmelden"}
      </Button>
      <div className="flex justify-between text-sm">
        <Link href="/registrieren" className="text-amber-300 hover:underline">
          Registrieren
        </Link>
        <Link href="/passwort-vergessen" className="text-zinc-400 hover:underline">
          Passwort vergessen?
        </Link>
      </div>
    </form>
  );
}
