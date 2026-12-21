import { Hono } from "hono";
import { getAuthSession, type AuthSession } from "../auth";
import type { Env } from "../env";
import { adminProducts } from "./admin-products";
import { adminMedia } from "./admin-media";
import { adminPayments } from "./admin-payments";
import { adminOrders } from "./admin-orders";
import { adminSettings } from "./admin-settings";
import { adminTheme } from "./admin-theme";
import { adminGateways } from "./admin-gateways";

type Variables = { session: AuthSession };

export const admin = new Hono<{ Bindings: Env; Variables: Variables }>();

admin.use("*", async (c, next) => {
  const session = await getAuthSession(c.env, c.req.raw.headers);
  if (!session) return c.json({ error: "unauthorized" }, 401);
  c.set("session", session);
  await next();
});

// Daftarkan setelah middleware di atas: semua route ini butuh sesi/admin.
admin.route("/products", adminProducts);
admin.route("/media", adminMedia);
admin.route("/payments", adminPayments);
admin.route("/orders", adminOrders);
admin.route("/settings", adminSettings);
admin.route("/theme", adminTheme);
admin.route("/payment-gateways", adminGateways);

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
