"use client";

import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { formatCredits, parseCredits } from "@/lib/money";
import { formatDateTime } from "@/lib/game-names";
import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Input";

type Invite = { id: string; code: string; maxUses: number | null; uses: number; active: boolean; expiresAt: string | null; createdAt: string };
type UserRow = { id: string; username: string; role: string; balanceCents: number; createdAt: string; lastActionAt: string | null };
type ApiUser = Omit<UserRow, "lastActionAt"> & { lastActionAt: string | null; lastLoginAt: string | null };

export function AdminView({ invites: initialInvites, users: initialUsers }: { invites: Invite[]; users: UserRow[] }) {
  const [invites, setInvites] = useState(initialInvites);
  const [users, setUsers] = useState(initialUsers);
  const [err, setErr] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(null);

  async function reloadInvites() {
    const r = await api<{ invites: Invite[] }>("/api/admin/invites");
    setInvites(r.invites);
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const days = Number(f.get("days") || 0);
    setErr(null);
    try {
      const r = await api<{ invite: Invite }>("/api/admin/invites", {
        code: String(f.get("code") || "").trim() || undefined,
        maxUses: f.get("maxUses") ? Number(f.get("maxUses")) : null,
        expiresAt: days > 0 ? new Date(Date.now() + days * 86_400_000).toISOString() : null,
      });
      setCreated(r.invite.code);
      form.reset();
      await reloadInvites();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : "Fehler.");
    }
  }

  async function toggle(i: Invite) {
    try {
      await api("/api/admin/invites", { id: i.id, active: !i.active }, "PATCH");
      await reloadInvites();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : "Fehler.");
    }
  }

  async function saveBalance() {
    if (!editing) return;
    const cents = parseCredits(editing.value);
    if (cents === null || cents < 0) return setErr("Ungültiger Betrag (z. B. 100,00).");
    try {
      await api("/api/admin/users", { userId: editing.id, balanceCents: cents }, "PATCH");
      const r = await api<{ users: ApiUser[] }>("/api/admin/users");
      setUsers(r.users.map((x) => ({ ...x, lastActionAt: x.lastActionAt ?? x.lastLoginAt })));
      setEditing(null);
      setErr(null);
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : "Fehler.");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-wide text-amber-300">Admin</h1>
      <FormError message={err} />

      <section className="space-y-3">
        <h2 className="text-sm font-bold tracking-widest text-zinc-400">EINLADUNGSCODES</h2>
        <form onSubmit={create} className="grid gap-3 rounded-xl bg-zinc-900 p-4 sm:grid-cols-4 sm:items-end">
          <Input label="Code (leer = zufällig)" name="code" maxLength={32} autoCapitalize="characters" />
          <Input label="Max. Nutzungen (leer = ∞)" name="maxUses" type="number" min={1} max={1000} />
          <Input label="Gültig (Tage, leer = ∞)" name="days" type="number" min={1} max={365} />
          <Button type="submit">Erstellen</Button>
        </form>
        {created && (
          <p className="rounded-lg bg-emerald-950 px-3 py-2 text-sm text-emerald-200">
            Neuer Code: <b className="select-all font-mono text-lg">{created}</b>
          </p>
        )}
        <div className="overflow-x-auto rounded-xl bg-zinc-900">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="p-2">Code</th>
                <th className="p-2">Nutzungen</th>
                <th className="p-2">Ablauf</th>
                <th className="p-2">Status</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {invites.map((i) => (
                <tr key={i.id} className="border-t border-white/5">
                  <td className="select-all p-2 font-mono">{i.code}</td>
                  <td className="p-2">
                    {i.uses} / {i.maxUses ?? "∞"}
                  </td>
                  <td className="p-2 text-xs">{i.expiresAt ? formatDateTime(i.expiresAt) : "–"}</td>
                  <td className="p-2">
                    {i.active ? <span className="text-emerald-400">aktiv</span> : <span className="text-zinc-500">deaktiviert</span>}
                  </td>
                  <td className="p-2 text-right">
                    <button onClick={() => toggle(i)} className="rounded bg-zinc-800 px-2 py-1 text-xs hover:bg-zinc-700">
                      {i.active ? "Deaktivieren" : "Aktivieren"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold tracking-widest text-zinc-400">NUTZER</h2>
        <div className="overflow-x-auto rounded-xl bg-zinc-900">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="p-2">Username</th>
                <th className="p-2 text-right">Guthaben</th>
                <th className="p-2">Registriert</th>
                <th className="p-2">Zuletzt aktiv</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-white/5">
                  <td className="p-2 font-semibold">
                    {u.username} {u.role === "admin" && <span className="text-[10px] text-amber-300">ADMIN</span>}
                  </td>
                  <td className="p-2 text-right font-mono">
                    {editing?.id === u.id ? (
                      <input
                        autoFocus
                        aria-label={`Neues Guthaben für ${u.username}`}
                        value={editing.value}
                        onChange={(e) => setEditing({ id: u.id, value: e.target.value })}
                        onKeyDown={(e) => e.key === "Enter" && saveBalance()}
                        className="w-28 rounded border border-zinc-600 bg-black px-2 py-1 text-right"
                      />
                    ) : (
                      formatCredits(u.balanceCents)
                    )}
                  </td>
                  <td className="p-2 text-xs">{formatDateTime(u.createdAt)}</td>
                  <td className="p-2 text-xs">{u.lastActionAt ? formatDateTime(u.lastActionAt) : "–"}</td>
                  <td className="p-2 text-right">
                    {editing?.id === u.id ? (
                      <span className="flex justify-end gap-1">
                        <button onClick={saveBalance} className="rounded bg-emerald-700 px-2 py-1 text-xs">
                          Speichern
                        </button>
                        <button onClick={() => setEditing(null)} className="rounded bg-zinc-800 px-2 py-1 text-xs">
                          Abbrechen
                        </button>
                      </span>
                    ) : (
                      <button
                        onClick={() => setEditing({ id: u.id, value: formatCredits(u.balanceCents) })}
                        className="rounded bg-zinc-800 px-2 py-1 text-xs hover:bg-zinc-700"
                      >
                        Guthaben setzen
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
