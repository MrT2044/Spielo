import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true });
const cents = (name: string) => bigint(name, { mode: "number" });

export const inviteCodes = pgTable("invite_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  maxUses: integer("max_uses"),
  uses: integer("uses").notNull().default(0),
  active: boolean("active").notNull().default(true),
  expiresAt: ts("expires_at"),
  createdBy: uuid("created_by").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: text("username").notNull(),
    usernameLower: text("username_lower").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    recoveryHash: text("recovery_hash").notNull(),
    role: text("role").notNull().default("player"),
    balanceCents: cents("balance_cents").notNull().default(10000),
    rescueSpinsLeft: integer("rescue_spins_left").notNull().default(0),
    rescueGame: text("rescue_game"),
    rescueCooldownUntil: ts("rescue_cooldown_until"),
    lastActionAt: ts("last_action_at"),
    inviteCodeId: uuid("invite_code_id").references((): AnyPgColumn => inviteCodes.id, {
      onDelete: "set null",
    }),
    createdAt: ts("created_at").notNull().defaultNow(),
    lastLoginAt: ts("last_login_at"),
  },
  (t) => [
    check("users_role_check", sql`${t.role} in ('player','admin')`),
    check("users_balance_check", sql`${t.balanceCents} >= 0`),
    check("users_rescue_check", sql`${t.rescueSpinsLeft} >= 0`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    createdAt: ts("created_at").notNull().defaultNow(),
    expiresAt: ts("expires_at").notNull(),
    userAgent: text("user_agent"),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const gameRounds = pgTable(
  "game_rounds",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    game: text("game").notNull(),
    betCents: cents("bet_cents").notNull(),
    stakeCents: cents("stake_cents").notNull(),
    baseWinCents: cents("base_win_cents").notNull(),
    finalWinCents: cents("final_win_cents"),
    isRescue: boolean("is_rescue").notNull().default(false),
    status: text("status").notNull(),
    details: jsonb("details").notNull().default({}),
    balanceAfterCents: cents("balance_after_cents"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("game_rounds_user_created_idx").on(t.userId, t.createdAt.desc()),
    index("game_rounds_final_win_idx").on(t.finalWinCents.desc()),
    index("game_rounds_game_idx").on(t.game),
    check("game_rounds_status_check", sql`${t.status} in ('open','settled')`),
    check("game_rounds_amounts_check", sql`${t.betCents} >= 0 and ${t.stakeCents} >= 0 and ${t.baseWinCents} >= 0`),
  ],
);

export const pendingWins = pgTable(
  "pending_wins",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    roundId: bigint("round_id", { mode: "number" })
      .notNull()
      .references(() => gameRounds.id, { onDelete: "cascade" }),
    game: text("game").notNull(),
    amountCents: cents("amount_cents").notNull(),
    mode: text("mode"),
    ladderIndex: integer("ladder_index"),
    cardDoubles: integer("card_doubles").notNull().default(0),
    cardHistory: jsonb("card_history").notNull().default([]),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check("pending_wins_mode_check", sql`${t.mode} is null or ${t.mode} in ('cards','ladder')`),
    check("pending_wins_amount_check", sql`${t.amountCents} >= 0`),
  ],
);

export const authAttempts = pgTable(
  "auth_attempts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    key: text("key").notNull(),
    success: boolean("success").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("auth_attempts_key_created_idx").on(t.key, t.createdAt)],
);

export const activityEvents = pgTable(
  "activity_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    payload: jsonb("payload").notNull().default({}),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("activity_events_created_idx").on(t.createdAt.desc())],
);

export type User = typeof users.$inferSelect;
export type GameRound = typeof gameRounds.$inferSelect;
export type PendingWin = typeof pendingWins.$inferSelect;
