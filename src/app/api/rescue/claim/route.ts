import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { claimRescue } from "@/server/rescue-service";

const Body = z.object({ slug: z.string().max(30) });

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const user = await requireUser();
  const { slug } = await parseBody(req, Body);
  return ok(await claimRescue(user.id, slug));
});
