import { Hono } from "hono";
import { cors } from "hono/cors";
import { createDb, schema } from "@tokobase/db";
import type { Env } from "./env";
import { createAuth } from "./auth";
import { admin } from "./routes/admin";
import { authStatus } from "./routes/auth-status";
import { products } from "./routes/products";
import { media } from "./routes/media";
import { checkout } from "./routes/checkout";
import { setup } from "./routes/setup";
import { paymentMethods } from "./routes/payment-methods";
import { webhooks } from "./routes/webhooks";
import { expireStaleOrders } from "@tokobase/core/expiry";
import { dispatchEvent } from "./plugins/registry";

const app = new Hono<{ Bindings: Env }>();

app.use("/api/*", (c, next) => {
  const adminOrigins = c.env.ADMIN_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? ["http://localhost:5173"];
  const storefrontOrigins = c.env.STOREFRONT_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? ["http://localhost:4321"];
  const allowed = [...new Set([...adminOrigins, ...storefrontOrigins])];
  // Return the middleware response: Hono answers OPTIONS preflight itself.
  return cors({ origin: allowed, credentials: true })(c, next);
});

app.get("/health", async (c) => {
  // Query ringan untuk memastikan binding D1 hidup.
  const db = createDb(c.env.DB);
  const row = await db.$client.prepare("select 1 as ok").first<{ ok: number }>();
  return c.json({ status: "ok", db: row?.ok === 1 });
});

app.get("/api/v1", (c) => c.json({ name: "tokobase-api", version: "v1" }));

app.all("/api/auth/*", async (c) => {
  // Satu toko = satu deployment: hanya akun admin pertama yang boleh mendaftar.
  if (c.req.method === "POST" && new URL(c.req.url).pathname === "/api/auth/sign-up/email") {
    const rows = await createDb(c.env.DB)
      .select({ id: schema.user.id })
      .from(schema.user)
      .limit(1);
    if (rows.length > 0) {
      return c.json({ message: "Pendaftaran ditutup: akun admin pertama sudah dibuat." }, 403);
    }
  }
  return createAuth(c.env).handler(c.req.raw);
});

app.route("/api/media", media);
app.route("/api/v1/setup", setup);
app.route("/api/v1/payment-methods", paymentMethods);
app.route("/api/v1/auth", authStatus);
app.route("/api/v1/products", products);
app.route("/api/v1/checkout", checkout);
app.route("/api/v1/admin", admin);

// TODO: /api/v1/cart (lihat docs/roadmap.md)
app.route("/api/v1/webhooks", webhooks);

app.notFound((c) => c.json({ error: "not_found" }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "internal_error" }, 500);
});

const scheduled = async (_controller: ScheduledController, env: Env, _ctx: ExecutionContext) => {
  try {
    const result = await expireStaleOrders(createDb(env.DB), new Date(), 100, {
      onExpired: (orderId) => dispatchEvent(env, { type: "order.expired", orderId }),
    });
    console.log("expiry cron", result);
  } catch (err) {
    console.error("expiry cron failed", err);
  }
};

export default { fetch: app.fetch, scheduled };
