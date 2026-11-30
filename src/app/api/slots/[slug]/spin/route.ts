import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { spinSlot } from "@/server/slot-service";

const Body = z.union([
  z.object({ betCents: z.number().int().positive() }),
  z.object({ rescue: z.literal(true) }),
]);

export const POST = handle(async (req: Request, ctx: RouteContext<"/api/slots/[slug]/spin">) => {
  checkOrigin(req);
  const user = await requireUser();
  const { slug } = await ctx.params;
  const body = await parseBody(req, Body);
  return ok(await spinSlot(user.id, slug, body));
});
