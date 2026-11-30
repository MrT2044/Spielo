"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Input";
import { RecoveryCodeView } from "@/components/auth/RecoveryCodeView";
import { PASSWORD_HINT } from "@/lib/auth/validation";

export function AccountSection() {
  const router = useRouter();
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rcErr, setRcErr] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function changePw(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("newPassword") !== f.get("newPassword2")) return setPwMsg({ ok: false, text: "Die Passwörter stimmen nicht überein." });
    setBusy(true);
    try {
      await api("/api/auth/change-password", { currentPassword: f.get("currentPassword"), newPassword: f.get("newPassword") });
      setPwMsg({ ok: true, text: "Passwort geändert. Andere Geräte wurden abgemeldet." });
      form.reset();
    } catch (err) {
      setPwMsg({ ok: false, text: err instanceof ApiError ? (err.code === "INVALID_INPUT" ? PASSWORD_HINT : err.message) : "Fehler." });
    } finally {
      setBusy(false);
    }
  }

  async function newCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setRcErr(null);
    try {
      const r = await api<{ recoveryCode: string }>("/api/auth/new-recovery-code", { currentPassword: new FormData(form).get("currentPassword") });
      setCode(r.recoveryCode);
      form.reset();
    } catch (err) {
      setRcErr(err instanceof ApiError ? err.message : "Fehler.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold tracking-widest text-zinc-400">KONTO</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <form onSubmit={changePw} className="space-y-3 rounded-xl bg-zinc-900 p-4">
          <h3 className="font-bold">Passwort ändern</h3>
          <Input label="Aktuelles Passwort" name="currentPassword" type="password" autoComplete="current-password" required />
          <Input label="Neues Passwort" name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required hint={PASSWORD_HINT} />
          <Input label="Neues Passwort wiederholen" name="newPassword2" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
          {pwMsg && (pwMsg.ok ? <p className="text-sm text-emerald-400">{pwMsg.text}</p> : <FormError message={pwMsg.text} />)}
          <Button type="submit" disabled={busy}>
            Speichern
          </Button>
        </form>
        <div className="space-y-3 rounded-xl bg-zinc-900 p-4">
          <h3 className="font-bold">Neuer Recovery-Code</h3>
          {code ? (
            <RecoveryCodeView code={code} doneLabel="Fertig" onDone={() => setCode(null)} />
          ) : (
            <form onSubmit={newCode} className="space-y-3">
              <p className="text-sm text-zinc-400">Der alte Code wird dabei ungültig.</p>
              <Input label="Aktuelles Passwort" name="currentPassword" type="password" autoComplete="current-password" required />
              <FormError message={rcErr} />
              <Button type="submit" variant="secondary" disabled={busy}>
                Code erzeugen
              </Button>
            </form>
          )}
        </div>
      </div>
      <Button
        variant="danger"
        onClick={async () => {
          await api("/api/auth/logout", {}).catch(() => {});
          router.replace("/login");
          router.refresh();
        }}
      >
        Abmelden
      </Button>
    </section>
  );
}
