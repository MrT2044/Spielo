import { z } from "zod";
import { checkOrigin, clientIp, handle, ok, parseBody } from "@/lib/http";
import { passwordSchema, usernameSchema } from "@/lib/auth/validation";
import { register } from "@/server/auth-service";

const Body = z.object({
  username: usernameSchema,
  password: passwordSchema,
  inviteCode: z.string().trim().min(1).max(64),
});

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const body = await parseBody(req, Body);
  const res = await register(body, { ip: clientIp(req), userAgent: req.headers.get("user-agent") });
  return ok(res);
});
