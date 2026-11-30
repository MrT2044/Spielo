import "server-only";
import bcrypt from "bcryptjs";

const COST = 12;
// Dummy-Hash, damit Login bei unbekanntem User gleich lange dauert (kein User-Enumeration per Timing).
const DUMMY_HASH = "$2b$12$/5ki5Nh8hR/PlZlBdi6vk.8s6N5Cb9ndETIqgp3q3BVxrypgaCDam";

export function hashPassword(pw: string) {
  return bcrypt.hash(pw, COST);
}

export function verifyPassword(pw: string, hash: string | null | undefined) {
  return bcrypt.compare(pw, hash ?? DUMMY_HASH).then((ok) => ok && !!hash);
}
