import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/auth/current-user";
import { newRecoveryCode } from "@/server/auth-service";

const Body = z.object({ currentPassword: z.string().max(200) });

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const user = await requireUser();
  const { currentPassword } = await parseBody(req, Body);
  return ok(await newRecoveryCode(user, currentPassword));
});
