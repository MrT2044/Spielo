import { handle, ok } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { history } from "@/server/stats-service";

export const GET = handle(async (req: Request) => {
  const user = await requireUser();
  const c = Number(new URL(req.url).searchParams.get("cursor"));
  return ok(await history(user.id, Number.isSafeInteger(c) && c > 0 ? c : undefined));
});
