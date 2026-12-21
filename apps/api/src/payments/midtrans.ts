import { formatRupiah } from "@tokobase/shared";
import type { PaymentStatus } from "@tokobase/db/schema";
import {
  WebhookVerificationError,
  type NormalizedPaymentEvent,
  type PaymentAdapter,
} from "@tokobase/core/payments";
import type { Env } from "../env";

type SnapResponse = { token: string; redirect_url: string; error_messages?: string[] };

type MidtransNotification = {
  order_id: string;
  transaction_id?: string;
  transaction_status: string;
  status_code: string;
  gross_amount: string;
  fraud_status?: string;
  signature_key: string;
};

function baseUrl(env: Env): string {
  return env.MIDTRANS_MODE === "production"
    ? "https://app.midtrans.com/snap/v1"
    : "https://app.sandbox.midtrans.com/snap/v1";
}

function eventStatus(notification: MidtransNotification): PaymentStatus | null {
  switch (notification.transaction_status) {
    case "settlement":
    case "capture":
      // Challenge fraud status still needs manual review; do not settle it.
      return notification.fraud_status === "CHALLENGE" ? null : "paid";
    case "expire":
      return "expired";
    case "cancel":
    case "deny":
      return "failed";
    case "refund":
    case "partial_refund":
      return "refunded";
    default:
      return null; // pending and unknown events are acknowledged but ignored
  }
}

async function sha512Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export const midtransAdapter: PaymentAdapter<Env> = {
  id: "midtrans",
  displayName: "Midtrans Snap",
  configKeys: ["MIDTRANS_SERVER_KEY"],

  async listMethods() {
    return [{ code: "snap", label: "Midtrans Snap" }];
  },

  async createPayment(input, env) {
    const serverKey = env.MIDTRANS_SERVER_KEY;
    if (!serverKey) throw new Error("MIDTRANS_SERVER_KEY belum diisi.");

    const response = await fetch(`${baseUrl(env)}/transactions`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${serverKey}:`)}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        transaction_details: { order_id: input.orderNumber, gross_amount: input.amount },
        customer_details: {
          email: input.customer.email,
          ...(input.customer.phone ? { phone: input.customer.phone } : {}),
        },
      }),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      throw new Error(`Midtrans ${response.status}: ${detail}`);
    }

    const snap = (await response.json()) as SnapResponse;
    return {
      // order_id dipakai sebagai providerRef agar webhook bisa mencocokkan pembayaran.
      providerRef: input.orderNumber,
      amount: input.amount,
      paymentUrl: snap.redirect_url,
      instructions: {
        snapToken: snap.token,
        redirectUrl: snap.redirect_url,
        amountLabel: formatRupiah(input.amount),
        note: "Selesaikan pembayaran melalui halaman Midtrans Snap.",
      },
    };
  },

  async parseWebhook(request, env): Promise<NormalizedPaymentEvent> {
    const serverKey = env.MIDTRANS_SERVER_KEY;
    if (!serverKey) throw new WebhookVerificationError("MIDTRANS_SERVER_KEY belum diisi.");

    const rawBody = await request.text();
    let payload: MidtransNotification;
    try {
      payload = JSON.parse(rawBody) as MidtransNotification;
    } catch {
      throw new WebhookVerificationError("Body notifikasi Midtrans bukan JSON.");
    }
    if (!payload.order_id || !payload.status_code || payload.gross_amount === undefined) {
      throw new WebhookVerificationError("Notifikasi Midtrans tidak lengkap.");
    }

    const expected = await sha512Hex(
      `${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`,
    );
    if (!constantTimeEqual(expected, (payload.signature_key ?? "").toLowerCase())) {
      throw new WebhookVerificationError("Signature notifikasi Midtrans tidak valid.");
    }

    const amount = Number(payload.gross_amount);
    return {
      eventId: `${payload.transaction_id ?? payload.order_id}:${payload.transaction_status}:${payload.status_code}`,
      providerRef: payload.order_id,
      type: `midtrans:${payload.transaction_status}`,
      status: eventStatus(payload),
      amount: Number.isFinite(amount) ? Math.round(amount) : undefined,
      raw: payload,
    };
  },
};
