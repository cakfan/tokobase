/**
 * Regression tests for the claim-then-act race fixes.
 * Dev-only: uses in-memory SQLite, not the Worker bundle.
 * Run with `bun run test:race` from apps/api.
 */
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { and, eq } from "drizzle-orm";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import * as schema from "../../../packages/db/src/schema";
import {
  confirmPayment,
  handlePaymentWebhook,
  PaymentConfirmationError,
  WebhookVerificationError,
  type Db,
} from "../../../packages/core/src/index";
import { transitionOrder, OrderTransitionError } from "../../../packages/core/src/index";
import { doitAdapter } from "../src/payments/doit";
import { flatShippingAdapter } from "../src/shipping/flat";
import { consoleEmailAdapter } from "../src/email/console";
import { midtransAdapter } from "../src/payments/midtrans";

const MIGRATIONS = join(import.meta.dir, "../../../packages/db/migrations");

const sqlite = new Database(":memory:");
for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql")).sort()) {
  sqlite.exec(await Bun.file(join(MIGRATIONS, file)).text());
}

const db = drizzle(sqlite, { schema });
// bun-sqlite has no D1-style batch; run each queued statement in order.
(db as unknown as { batch: (queries: unknown[]) => Promise<unknown[]> }).batch = async (queries) =>
  queries.map((query) => db.run((query as { getSQL(): never }).getSQL()));

const coreDb = db as unknown as Db;

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(`FAIL: ${message}`);
  console.log(`ok: ${message}`);
}

function seedOrder(options: { slug: string; sku: string; paymentProvider?: string; providerRef?: string | null }) {
  const productId = crypto.randomUUID();
  const variantId = crypto.randomUUID();
  const orderId = crypto.randomUUID();
  const paymentId = crypto.randomUUID();
  const now = new Date();

  db.insert(schema.products).values({
    id: productId,
    slug: options.slug,
    name: options.slug,
    status: "active",
    createdAt: now,
    updatedAt: now,
  }).run();
  db.insert(schema.productVariants).values({
    id: variantId,
    productId,
    sku: options.sku,
    name: options.sku,
    price: 25000,
    stock: 10,
    reserved: 2,
  }).run();
  db.insert(schema.orders).values({
    id: orderId,
    number: `INV-${options.slug}`,
    status: "awaiting_payment",
    customerEmail: "buyer@test.local",
    subtotal: 50000,
    shippingCost: 0,
    discountTotal: 0,
    total: 50000,
    createdAt: now,
    updatedAt: now,
  }).run();
  db.insert(schema.orderItems).values({
    id: crypto.randomUUID(),
    orderId,
    variantId,
    sku: options.sku,
    name: options.sku,
    unitPrice: 25000,
    quantity: 2,
    lineTotal: 50000,
  }).run();
  db.insert(schema.payments).values({
    id: paymentId,
    orderId,
    provider: options.paymentProvider ?? "manual",
    providerRef: options.providerRef ?? null,
    amount: 50000,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  }).run();
  db.insert(schema.orderEvents).values({
    id: crypto.randomUUID(),
    orderId,
    fromStatus: null,
    toStatus: "awaiting_payment",
    actor: "customer",
    createdAt: now,
  }).run();

  return { orderId, paymentId, variantId };
}

function countEvents(orderId: string, toStatus: string) {
  return db
    .select({ id: schema.orderEvents.id })
    .from(schema.orderEvents)
    .where(and(eq(schema.orderEvents.orderId, orderId), eq(schema.orderEvents.toStatus, toStatus)))
    .all().length;
}

console.log("--- confirmPayment twice ---");
{
  const { orderId, paymentId, variantId } = seedOrder({ slug: "race-confirm", sku: "RACE-1" });
  const first = await confirmPayment(coreDb, paymentId, 50000, "admin:test");
  assert(first.status === "paid", "first confirmation succeeds");

  let rejected = false;
  try {
    await confirmPayment(coreDb, paymentId, 50000, "admin:test");
  } catch (error) {
    rejected = error instanceof PaymentConfirmationError && error.code === "invalid_transition";
  }
  assert(rejected, "second confirmation is rejected");
  assert(countEvents(orderId, "paid") === 1, "only one paid audit event");

  const [variant] = db.select().from(schema.productVariants).where(eq(schema.productVariants.id, variantId)).all();
  assert(variant?.stock === 8 && variant?.reserved === 0, "stock decremented exactly once");
}

console.log("--- transitionOrder twice ---");
{
  const { orderId } = seedOrder({ slug: "race-transition", sku: "RACE-2" });
  const first = await transitionOrder(coreDb, orderId, "paid", "admin:test");
  assert(first.to === "paid", "first transition succeeds");

  let rejected = false;
  try {
    await transitionOrder(coreDb, orderId, "paid", "admin:test");
  } catch (error) {
    rejected = error instanceof OrderTransitionError && error.code === "invalid_transition";
  }
  assert(rejected, "second transition is rejected");
  assert(countEvents(orderId, "paid") === 1, "only one paid audit event from admin transition");
}

console.log("--- duplicate webhook ---");
{
  const { orderId } = seedOrder({
    slug: "race-webhook",
    sku: "RACE-3",
    paymentProvider: "doit",
    providerRef: "pay_race",
  });
  const secret = "test_secret_for_regression_only";
  const body = JSON.stringify({
    id: "evt_race",
    type: "payment.paid",
    data: { id: "pay_race", status: "paid", amount: 50000 },
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${body}`));
  const v1 = Array.from(new Uint8Array(signature)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const request = () => new Request("https://example.test/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json", "PayBridge-Signature": `t=${timestamp},v1=${v1}` },
    body,
  });
  const env = { DOIT_WEBHOOK_SECRET: secret } as Parameters<typeof handlePaymentWebhook>[4];

  const first = await handlePaymentWebhook(coreDb, doitAdapter, request(), env);
  assert(first.status === "applied", "signed webhook is applied");
  const second = await handlePaymentWebhook(coreDb, doitAdapter, request(), env);
  assert(second.status === "duplicate", "replayed webhook is a duplicate");
  assert(countEvents(orderId, "paid") === 1, "only one paid audit event from webhook");

  const [event] = db.select().from(schema.paymentEvents).where(eq(schema.paymentEvents.eventId, "evt_race")).all();
  assert(event?.outcome === "applied", "payment event marked applied once");

  let rejected = false;
  const badRequest = new Request("https://example.test/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json", "PayBridge-Signature": `t=${timestamp},v1=${"0".repeat(64)}` },
    body,
  });
  try {
    await handlePaymentWebhook(coreDb, doitAdapter, badRequest, env);
  } catch (error) {
    rejected = error instanceof WebhookVerificationError;
  }
  assert(rejected, "bad signature is rejected");
}

console.log("--- midtrans signature ---");
{
  const key = "test_server_key";
  const body = JSON.stringify({
    order_id: "INV-MID-1",
    status_code: "200",
    gross_amount: "100000.00",
    transaction_status: "settlement",
    fraud_status: "ACCEPT",
    transaction_id: "trx-1",
    signature_key: "",
  });
  const notification = JSON.parse(body) as Record<string, string>;
  const digest = await crypto.subtle.digest(
    "SHA-512",
    new TextEncoder().encode(
      `${notification.order_id}${notification.status_code}${notification.gross_amount}${key}`,
    ),
  );
  notification.signature_key = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  const request = () =>
    new Request("https://example.test/midtrans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notification),
    });
  const env = { MIDTRANS_SERVER_KEY: key } as Parameters<typeof midtransAdapter.parseWebhook>[1];
  const parsed = await midtransAdapter.parseWebhook(request(), env);
  assert(parsed.status === "paid" && parsed.amount === 100000, "valid Midtrans notification maps to paid");
  assert(parsed.providerRef === "INV-MID-1", "Midtrans order_id becomes providerRef");

  const forged = { ...notification, signature_key: "0".repeat(128) };
  let rejected = false;
  try {
    await midtransAdapter.parseWebhook(
      new Request("https://example.test/midtrans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(forged),
      }),
      env,
    );
  } catch (error) {
    rejected = error instanceof WebhookVerificationError;
  }
  assert(rejected, "forged Midtrans signature is rejected");
}

console.log("--- shipping and email adapters ---");
{
  const env = { SHIPPING_FLAT_RATE: "15000", SHIPPING_FREE_THRESHOLD: "200000" } as Parameters<typeof flatShippingAdapter.quote>[1];
  const paid = await flatShippingAdapter.quote({ subtotal: 100000, items: [{ variantId: "x", quantity: 1 }] }, env);
  assert(paid.cost === 15000, "flat shipping applies the configured rate");
  const free = await flatShippingAdapter.quote({ subtotal: 250000, items: [{ variantId: "x", quantity: 1 }] }, env);
  assert(free.cost === 0 && free.label === "Gratis ongkos kirim", "free threshold waives shipping");
  await consoleEmailAdapter.send({ to: "buyer@test.local", subject: "test", text: "test" }, {} as Parameters<typeof consoleEmailAdapter.send>[1]);
  assert(true, "console email adapter sends without throwing");
}

console.log("All race regression tests passed.");
