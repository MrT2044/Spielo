import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(20)
  .regex(/^[a-zA-Z0-9_]+$/);

/** bcrypt verarbeitet max. 72 Bytes. */
export const passwordSchema = z
  .string()
  .min(8)
  .max(72)
  .refine((s) => new TextEncoder().encode(s).length <= 72);

export const USERNAME_HINT = "3–20 Zeichen: Buchstaben, Ziffern, Unterstrich.";
export const PASSWORD_HINT = "Mindestens 8 Zeichen (max. 72).";
