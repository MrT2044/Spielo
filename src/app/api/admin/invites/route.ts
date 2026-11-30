import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/current-user";
import { createInvite, listInvites, setInviteActive } from "@/server/invite-service";

export const GET = handle(async () => {
  await requireAdmin();
  return ok({ invites: await listInvites() });
});

const Post = z.object({
  code: z.string().trim().max(32).optional(),
  maxUses: z.number().int().min(1).max(1000).nullable().optional(),
  expiresAt: z.iso.datetime().nullable().optional(),
});

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const admin = await requireAdmin();
  const b = await parseBody(req, Post);
  const invite = await createInvite({
    code: b.code || undefined,
    maxUses: b.maxUses ?? null,
    expiresAt: b.expiresAt ? new Date(b.expiresAt) : null,
    createdBy: admin.id,
  });
  return ok({ invite });
});

const Patch = z.object({ id: z.uuid(), active: z.boolean() });

export const PATCH = handle(async (req: Request) => {
  checkOrigin(req);
  await requireAdmin();
  const { id, active } = await parseBody(req, Patch);
  await setInviteActive(id, active);
  return ok({ ok: true });
});
