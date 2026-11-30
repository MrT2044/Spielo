import { z } from "zod";
import { checkOrigin, clientIp, handle, ok, parseBody } from "@/lib/http";
import { login } from "@/server/auth-service";

const Body = z.object({ username: z.string().max(40), password: z.string().max(200) });

export const POST = handle(async (req: Request) => {
  checkOrigin(req);
  const body = await parseBody(req, Body);
  await login(body, { ip: clientIp(req), userAgent: req.headers.get("user-agent") });
  return ok({ ok: true });
});
