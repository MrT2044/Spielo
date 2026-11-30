import { handle, ok } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { userStats } from "@/server/stats-service";

export const GET = handle(async () => {
  const user = await requireUser();
  return ok(await userStats(user.id));
});
