import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/current-user";
import { listUsers, setBalance } from "@/server/admin-service";

export const GET = handle(async () => {
  await requireAdmin();
  return ok({ users: await listUsers() });
});

const Patch = z.object({ userId: z.uuid(), balanceCents: z.number().int().min(0) });

export const PATCH = handle(async (req: Request) => {
  checkOrigin(req);
  await requireAdmin();
  const { userId, balanceCents } = await parseBody(req, Patch);
  return ok(await setBalance(userId, balanceCents));
});
