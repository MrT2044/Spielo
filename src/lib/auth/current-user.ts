import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { sessions, users, type User } from "@/lib/db/schema";
import { SESSION_REFRESH_DAYS } from "@/lib/config";
import { AppError } from "@/lib/http";
import { sha256 } from "./recovery";
import { readSessionToken, sessionExpiry, setSessionCookie } from "./session";

export type CurrentUser = User & { sessionId: string };

/** Liest Session-Cookie → User. Einmal pro Request (React cache). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = await readSessionToken();
  if (!token) return null;
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.tokenHash, sha256(token)))
    .limit(1);
  if (!row) return null;
  if (row.session.expiresAt.getTime() <= Date.now()) {
    await db.delete(sessions).where(eq(sessions.id, row.session.id));
    return null;
  }
  // Sliding Expiry
  if (row.session.expiresAt.getTime() - Date.now() < SESSION_REFRESH_DAYS * 86_400_000) {
    const expiresAt = sessionExpiry();
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, row.session.id));
    try {
      await setSessionCookie(token, expiresAt); // klappt nur in Route Handlern, nicht in Server Components
    } catch {}
  }
  return { ...row.user, sessionId: row.session.id };
});

export async function requireUser() {
  const u = await getCurrentUser();
  if (!u) throw new AppError("UNAUTHORIZED", "Bitte melde dich an.", 401);
  return u;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") throw new AppError("FORBIDDEN", "Keine Berechtigung.", 403);
  return u;
}
