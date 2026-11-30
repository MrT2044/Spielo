import { checkOrigin, handle, ok } from "@/lib/http";
import { deleteCurrentSession } from "@/lib/auth/session";

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  await deleteCurrentSession();
  return ok({ ok: true });
});
