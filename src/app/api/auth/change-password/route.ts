import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { passwordSchema } from "@/lib/auth/validation";
import { requireUser } from "@/lib/auth/current-user";
import { changePassword } from "@/server/auth-service";

const Body = z.object({ currentPassword: z.string().max(200), newPassword: passwordSchema });

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const user = await requireUser();
  const { currentPassword, newPassword } = await parseBody(req, Body);
  await changePassword(user, currentPassword, newPassword);
  return ok({ ok: true });
});
