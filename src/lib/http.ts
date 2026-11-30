import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Origin-Check gegen CSRF: POST/PATCH nur von APP_ORIGIN. */
export function checkOrigin(req: Request) {
  const expected = process.env.APP_ORIGIN;
  const origin = req.headers.get("origin");
  if (!expected || origin !== expected) {
    throw new AppError("BAD_ORIGIN", "Ungültige Anfrage-Herkunft.", 403);
  }
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    raw = {};
  }
  const res = schema.safeParse(raw);
  if (!res.success) throw new AppError("INVALID_INPUT", "Ungültige Eingabe.", 400);
  return res.data;
}

export function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Einheitlicher Wrapper für Route Handler: fängt AppError ab. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof AppError) return fail(e.code, e.message, e.status);
      console.error(e);
      return fail("INTERNAL", "Interner Fehler. Bitte später erneut versuchen.", 500);
    }
  };
}
