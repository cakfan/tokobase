import { eq } from "drizzle-orm";
import { formatRupiah } from "@tokobase/shared";
import { createDb, schema } from "@tokobase/db";
import type { CheckoutResult } from "@tokobase/core/checkout";
import type { Env } from "../env";
import { emailAdapter } from "./registry";

export async function sendOrderCreated(env: Env, result: CheckoutResult): Promise<void> {
  const lines = [
    `Halo, pesanan ${result.orderNumber} berhasil dibuat.`,
    `Total tagihan: ${formatRupiah(result.total)}`,
    `Ongkos kirim: ${result.shipping.label} (${formatRupiah(result.shipping.cost)})`,
    `Jumlah transfer: ${formatRupiah(result.payment.amount)}`,
  ];
  const instructions = result.payment.instructions;
  if (instructions?.bank && instructions?.accountNumber) {
    lines.push(`Rekening: ${instructions.bank} ${instructions.accountNumber} a.n. ${instructions.accountHolder ?? "-"}`);
  }
  if (typeof instructions?.hostedUrl === "string") {
    lines.push(`Halaman pembayaran: ${instructions.hostedUrl}`);
  }
  lines.push(`Batas bayar: ${result.expiresAt.toLocaleString("id-ID")}`);

  await emailAdapter(env).send(
    {
      to: result.customerEmail,
      subject: `Pesanan ${result.orderNumber} dibuat`,
      text: lines.join("\n"),
    },
    env,
  );
}

export async function sendPaymentPaid(env: Env, orderId: string, amount: number): Promise<void> {
  const db = createDb(env.DB);
  const [order] = await db
    .select({ email: schema.orders.customerEmail, number: schema.orders.number })
    .from(schema.orders)
    .where(eq(schema.orders.id, orderId))
    .limit(1);
  if (!order) return;

  await emailAdapter(env).send(
    {
      to: order.email,
      subject: `Pembayaran pesanan ${order.number} diterima`,
      text: [
        `Halo, pembayaran ${formatRupiah(amount)} untuk pesanan ${order.number} sudah kami terima.`,
        "Pesanan Anda akan segera diproses.",
      ].join("\n"),
    },
    env,
  );
}

export async function sendSafetyNote(env: Env, to: string, text: string): Promise<void> {
  await emailAdapter(env).send({ to, subject: "Pemberitahuan pembayaran", text }, env);
}
