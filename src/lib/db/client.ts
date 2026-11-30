import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL fehlt");
  // prepare:false ist nötig für den Supabase Transaction Pooler; kleiner Pool wegen Serverless.
  return postgres(url, { prepare: false, max: 3, idle_timeout: 20 });
}

const g = globalThis as unknown as { __casinoSql?: ReturnType<typeof postgres> };
export const sql = g.__casinoSql ?? createClient();
if (process.env.NODE_ENV !== "production") g.__casinoSql = sql;

export const db = drizzle(sql, { schema });
export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
