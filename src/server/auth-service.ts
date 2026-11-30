import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { sessions, users } from "@/lib/db/schema";
import { START_BALANCE_CENTS } from "@/lib/config";
import { AppError } from "@/lib/http";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { generateRecoveryCode, hashRecoveryCode, recoveryMatches } from "@/lib/auth/recovery";
import { assertNotLimited, recordAttempt } from "@/lib/auth/rate-limit";
import { createSession } from "@/lib/auth/session";
import { consumeInvite } from "./invite-service";
import { recordEvent } from "./activity-service";

const LOGIN_FAIL = new AppError("BAD_CREDENTIALS", "Username oder Passwort falsch.", 401);

function adminNames() {
  return (process.env.ADMIN_USERNAMES ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export async function register(
  input: { username: string; password: string; inviteCode: string },
  ctx: { ip: string; userAgent: string | null },
) {
  const ipKey = `register:${ctx.ip}`;
  await assertNotLimited([{ key: ipKey, max: 5, windowMin: 60, failuresOnly: false }]);
  await recordAttempt(ipKey, true);

  const usernameLower = input.username.toLowerCase();
  const passwordHash = await hashPassword(input.password);
  const recoveryCode = generateRecoveryCode();

  await db.transaction(async (tx) => {
    const inviteId = await consumeInvite(tx, input.inviteCode);
    const [existing] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.usernameLower, usernameLower));
    if (existing) throw new AppError("USERNAME_TAKEN", "Dieser Username ist schon vergeben.", 409);
    const [user] = await tx
      .insert(users)
      .values({
        username: input.username,
        usernameLower,
        passwordHash,
        recoveryHash: hashRecoveryCode(recoveryCode),
        role: adminNames().includes(usernameLower) ? "admin" : "player",
        balanceCents: START_BALANCE_CENTS,
        inviteCodeId: inviteId,
        lastLoginAt: new Date(),
      })
      .onConflictDoNothing()
      .returning({ id: users.id });
    if (!user) throw new AppError("USERNAME_TAKEN", "Dieser Username ist schon vergeben.", 409);
    await recordEvent(user.id, "registered", {}, tx);
    await createSession(user.id, ctx.userAgent, tx);
  });
  return { recoveryCode };
}

export async function login(
  input: { username: string; password: string },
  ctx: { ip: string; userAgent: string | null },
) {
  const usernameLower = input.username.trim().toLowerCase();
  const userKey = `login:${usernameLower}`;
  const ipKey = `ip:${ctx.ip}`;
  await assertNotLimited([
    { key: userKey, max: 5, windowMin: 15 },
    { key: ipKey, max: 20, windowMin: 15 },
  ]);
  const [user] = await db.select().from(users).where(eq(users.usernameLower, usernameLower));
  const okPw = await verifyPassword(input.password, user?.passwordHash);
  if (!user || !okPw) {
    await recordAttempt(userKey, false);
    await recordAttempt(ipKey, false);
    throw LOGIN_FAIL;
  }
  await recordAttempt(userKey, true);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id, ctx.userAgent);
}

export async function recover(input: { username: string; recoveryCode: string; newPassword: string }) {
  const usernameLower = input.username.trim().toLowerCase();
  const key = `recover:${usernameLower}`;
  await assertNotLimited([{ key, max: 5, windowMin: 60 }]);
  const [user] = await db.select().from(users).where(eq(users.usernameLower, usernameLower));
  if (!user || !recoveryMatches(input.recoveryCode, user.recoveryHash)) {
    await recordAttempt(key, false);
    throw new AppError("BAD_RECOVERY", "Username oder Recovery-Code falsch.", 401);
  }
  const recoveryCode = generateRecoveryCode();
  const passwordHash = await hashPassword(input.newPassword);
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, recoveryHash: hashRecoveryCode(recoveryCode) })
      .where(eq(users.id, user.id));
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
  });
  await recordAttempt(key, true);
  return { recoveryCode };
}

async function assertCurrentPassword(userId: string, hash: string, pw: string) {
  const key = `pw:${userId}`;
  await assertNotLimited([{ key, max: 5, windowMin: 15 }]);
  if (!(await verifyPassword(pw, hash))) {
    await recordAttempt(key, false);
    throw new AppError("BAD_PASSWORD", "Aktuelles Passwort ist falsch.", 401);
  }
}

export async function changePassword(
  user: { id: string; passwordHash: string; sessionId: string },
  currentPassword: string,
  newPassword: string,
) {
  await assertCurrentPassword(user.id, user.passwordHash, currentPassword);
  const passwordHash = await hashPassword(newPassword);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id));
    // Alle anderen Geräte abmelden.
    await tx.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.id, user.sessionId)));
  });
}

export async function newRecoveryCode(user: { id: string; passwordHash: string }, currentPassword: string) {
  await assertCurrentPassword(user.id, user.passwordHash, currentPassword);
  const recoveryCode = generateRecoveryCode();
  await db.update(users).set({ recoveryHash: hashRecoveryCode(recoveryCode) }).where(eq(users.id, user.id));
  return { recoveryCode };
}
