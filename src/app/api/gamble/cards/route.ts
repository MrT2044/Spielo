import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { gambleCards } from "@/server/gamble-service";

const Body = z.object({ color: z.enum(["red", "black"]) });

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const user = await requireUser();
  const { color } = await parseBody(req, Body);
  return ok(await gambleCards(user.id, color));
});
