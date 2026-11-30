import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listInvites } from "@/server/invite-service";
import { listUsers } from "@/server/admin-service";
import { AdminView } from "./AdminView";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") notFound();
  const [invites, users] = await Promise.all([listInvites(), listUsers()]);
  return (
    <AdminView
      invites={invites.map((i) => ({
        id: i.id,
        code: i.code,
        maxUses: i.maxUses,
        uses: i.uses,
        active: i.active,
        expiresAt: i.expiresAt?.toISOString() ?? null,
        createdAt: i.createdAt.toISOString(),
      }))}
      users={users.map((u) => ({
        id: u.id,
        username: u.username,
        role: u.role,
        balanceCents: u.balanceCents,
        createdAt: u.createdAt.toISOString(),
        lastActionAt: (u.lastActionAt ?? u.lastLoginAt)?.toISOString() ?? null,
      }))}
    />
  );
}
