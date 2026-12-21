import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import { OrderTransitionError, transitionOrder } from "@tokobase/core/orders";
import { ORDER_TRANSITIONS } from "@tokobase/core/state-machine";
import { dispatchEvent } from "../plugins/registry";
import { orderStatusSchema, orderStatusUpdateSchema } from "@tokobase/shared";
import type { AuthSession } from "../auth";
import type { Env } from "../env";

export const adminOrders = new Hono<{ Bindings: Env; Variables: { session: AuthSession } }>();

adminOrders.get("/", async (c) => {
  const db = createDb(c.env.DB);
  const status = orderStatusSchema.safeParse(c.req.query("status"));
  const query = db
    .select({
      id: schema.orders.id,
      number: schema.orders.number,
      status: schema.orders.status,
      customerEmail: schema.orders.customerEmail,
      total: schema.orders.total,
      createdAt: schema.orders.createdAt,
    })
    .from(schema.orders);
  const rows = status.success
    ? await query.where(eq(schema.orders.status, status.data)).orderBy(desc(schema.orders.createdAt)).limit(100)
    : await query.orderBy(desc(schema.orders.createdAt)).limit(100);
  return c.json({ orders: rows });
});

adminOrders.get("/:id", async (c) => {
  const db = createDb(c.env.DB);
  const id = c.req.param("id");
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, id)).limit(1);
  if (!order) return c.json({ error: "not_found" }, 404);

  const [items, payments, events] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)),
    db.select().from(schema.payments).where(eq(schema.payments.orderId, id)).orderBy(desc(schema.payments.createdAt)),
    db.select().from(schema.orderEvents).where(eq(schema.orderEvents.orderId, id)).orderBy(desc(schema.orderEvents.createdAt)),
  ]);

  return c.json({ order: { ...order, items, payments, events } });
});

adminOrders.get("/:id/transitions", async (c) => {
  const [order] = await createDb(c.env.DB)
    .select({ status: schema.orders.status })
    .from(schema.orders)
    .where(eq(schema.orders.id, c.req.param("id")))
    .limit(1);
  if (!order) return c.json({ error: "not_found" }, 404);
  return c.json({ from: order.status, transitions: ORDER_TRANSITIONS[order.status] });
});

adminOrders.post("/:id/status", async (c) => {
  const parsed = orderStatusUpdateSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);

  try {
    const actor = `admin:${c.get("session").user.id}`;
    const result = await transitionOrder(
      createDb(c.env.DB),
      c.req.param("id"),
      parsed.data.status,
      actor,
      parsed.data.reason,
    );
    await dispatchEvent(c.env, {
      type: "order.status_changed",
      orderId: result.orderId,
      from: result.from,
      to: result.to,
      actor,
    });
    return c.json(result);
  } catch (err) {
    if (err instanceof OrderTransitionError) {
      return c.json(
        { error: err.code, message: err.message },
        err.code === "not_found" ? 404 : 409,
      );
    }
    throw err;
  }
});
