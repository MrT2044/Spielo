import { z } from "zod";
import { checkOrigin, handle, ok, parseBody } from "@/lib/http";
import { passwordSchema } from "@/lib/auth/validation";
import { recover } from "@/server/auth-service";

const Body = z.object({
  username: z.string().max(40),
  recoveryCode: z.string().max(40),
  newPassword: passwordSchema,
});

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  return ok(await recover(await parseBody(req, Body)));
});
