import { checkOrigin, handle, ok } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { ladderClimb } from "@/server/gamble-service";

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const user = await requireUser();
  return ok(await ladderClimb(user.id));
});
