import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { spinRoulette } from "@/server/roulette-service";

const Body = z.object({
  bets: z
    .array(
      z.object({
        type: z.string().max(20),
        numbers: z.array(z.number().int().min(0).max(36)).min(1).max(18),
        amountCents: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(200),
});

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const user = await requireUser();
  const { bets } = await parseBody(req, Body);
  return ok(await spinRoulette(user.id, bets));
});
