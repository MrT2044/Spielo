import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db, type Tx } from "@/lib/db/client";
import { sessions } from "@/lib/db/schema";
import { SESSION_DAYS } from "@/lib/config";
import { sha256 } from "./recovery";

export const SESSION_COOKIE = "session";
const DAY_MS = 86_400_000;

export function newSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function sessionExpiry() {
  return new Date(Date.now() + SESSION_DAYS * DAY_MS);
}

export async function setSessionCookie(token: string, expires: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Legt Session an (optional innerhalb einer Transaktion) und setzt das Cookie. */
export async function createSession(userId: string, userAgent: string | null, tx?: Tx) {
  const token = newSessionToken();
  const expiresAt = sessionExpiry();
  await (tx ?? db).insert(sessions).values({
    userId,
    tokenHash: sha256(token),
    expiresAt,
    userAgent: userAgent?.slice(0, 300) ?? null,
  });
  await setSessionCookie(token, expiresAt);
}

export async function readSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

export async function deleteCurrentSession() {
  const token = await readSessionToken();
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  await clearSessionCookie();
}
