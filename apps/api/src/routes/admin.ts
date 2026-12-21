import { Hono } from "hono";
import { getAuthSession, type AuthSession } from "../auth";
import type { Env } from "../env";

type Variables = { session: AuthSession };

export const admin = new Hono<{ Bindings: Env; Variables: Variables }>();

admin.use("*", async (c, next) => {
  const session = await getAuthSession(c.env, c.req.raw.headers);
  if (!session) return c.json({ error: "unauthorized" }, 401);
  c.set("session", session);
  await next();
});

admin.get("/me", (c) => {
  const { user } = c.get("session");
  return c.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      twoFactorEnabled: user.twoFactorEnabled,
    },
  });
});
