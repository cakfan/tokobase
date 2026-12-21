import { formatRupiah } from "@tokobase/shared";
import type { PaymentStatus } from "@tokobase/db/schema";
import {
  WebhookVerificationError,
  type NormalizedPaymentEvent,
  type PaymentAdapter,
} from "@tokobase/core/payments";
import type { Env } from "../env";

const BASE_URL = "https://pay.doit.id/v1";

const FALLBACK_METHODS = [
  { code: "qris", label: "QRIS" },
  { code: "va_bni", label: "Virtual Account BNI" },
  { code: "va_bmri", label: "Virtual Account Mandiri" },
];

type DoitPayment = {
  id: string;
  status: string;
  amount: number;
  rail: string | null;
  reference: string;
  qr_content: string | null;
  va_number: string | null;
  va_bank: string | null;
  hosted_url: string | null;
  fee_amount: number | null;
  total_amount: number;
  expires_at: string | null;
};

type DoitEvent = {
  id: string;
  type: string;
  data?: DoitPayment;
};

function railForMethod(method?: string): { rail: "qris" | "va" | "any"; vaBank?: string } {
  const value = (method ?? "").toLowerCase();
  if (value === "qris") return { rail: "qris" };
  const vaBanks: Record<string, string> = {
    va_bmri: "bmri",
    va_bnia: "bnia",
    va_brin: "brin",
    va_bsyi: "bsyi",
    va_cimb: "cimb",
    va_permata: "permata",
    va_maybank: "maybank",
    va_danamon: "danamon",
    va_neo: "neo",
  };
  if (vaBanks[value]) return { rail: "va", vaBank: vaBanks[value] };
  return { rail: "any" };
}

function mapStatus(status: string | undefined): PaymentStatus | null {
  switch (status) {
    case "pending":
      return "pending";
    case "paid":
      return "paid";
    case "expired":
      return "expired";
    case "failed":
      return "failed";
    case "refunded":
      return "refunded";
    default:
      return null;
  }
}

function eventStatus(type: string): PaymentStatus | null {
  switch (type) {
    case "payment.paid":
      return "paid";
    case "payment.expired":
      return "expired";
    case "refund.succeeded":
      return "refunded";
    default:
      // webhook.test, invoice.created, payment.proof_uploaded, refund.failed, ...
      return null;
  }
}

async function verifySignature(header: string | null, rawBody: string, secret: string): Promise<boolean> {
  if (!header) return false;
  const parts = new Map(
    header.split(",").map((item) => {
      const [key, value] = item.split("=");
      return [key?.trim() ?? "", (value ?? "").trim()];
    }),
  );
  const timestamp = parts.get("t") ?? "";
  const received = (parts.get("v1") ?? "").toLowerCase();
  if (!/^\d+$/.test(timestamp) || !/^[0-9a-f]{64}$/.test(received)) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${rawBody}`));
  const expected = Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  // Constant-time comparison of equal-length hex strings.
  let difference = 0;
  for (let i = 0; i < expected.length; i++) {
    difference |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  }
  return difference === 0;
}

async function doitFetch(path: string, apiKey: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
}

export const doitAdapter: PaymentAdapter<Env> = {
  id: "doit",
  displayName: "doit.id (QRIS / VA)",
  configKeys: ["DOIT_API_KEY", "DOIT_WEBHOOK_SECRET"],

  async listMethods(env) {
    const apiKey = env.DOIT_API_KEY;
    if (!apiKey) return FALLBACK_METHODS;
    try {
      const response = await doitFetch("/methods", apiKey);
      if (!response.ok) return FALLBACK_METHODS;
      const payload = (await response.json()) as {
        data?: Array<{ code: string; label: string; within_limits?: boolean }>;
      };
      const methods = (payload.data ?? [])
        .filter((item) => item.within_limits !== false)
        .map((item) => ({ code: item.code, label: item.label }));
      return methods.length ? methods : FALLBACK_METHODS;
    } catch {
      return FALLBACK_METHODS;
    }
  },

  async createPayment(input, env) {
    const apiKey = env.DOIT_API_KEY;
    if (!apiKey) throw new Error("DOIT_API_KEY belum diisi.");

    const { rail, vaBank } = railForMethod(input.method);
    const expiresIn = Math.max(60, Math.floor((input.expiresAt.getTime() - Date.now()) / 1000));
    const body: Record<string, unknown> = {
      amount: input.amount,
      rail,
      reference: input.orderNumber,
      expires_in: expiresIn,
      customer: {
        name: input.customer.email,
        phone: input.customer.phone ?? undefined,
      },
      return_url: input.returnUrl || undefined,
      metadata: { paymentId: input.paymentId },
    };
    if (vaBank) body.va_bank = vaBank;

    const response = await doitFetch("/payments", apiKey, {
      method: "POST",
      headers: { "Idempotency-Key": input.paymentId },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      throw new Error(`doit.id ${response.status}: ${detail}`);
    }

    const payment = (await response.json()) as DoitPayment;
    return {
      providerRef: payment.id,
      // Tagihan kami memakai `amount` (biaya customer mengubah `total_amount`, bukan amount).
      amount: payment.amount,
      paymentUrl: payment.hosted_url ?? undefined,
      instructions: {
        rail: payment.rail,
        qrContent: payment.qr_content,
        vaNumber: payment.va_number,
        vaBank: payment.va_bank,
        hostedUrl: payment.hosted_url,
        totalAmount: payment.total_amount,
        amountLabel: formatRupiah(payment.total_amount),
        feeAmount: payment.fee_amount,
        expiresAt: payment.expires_at,
      },
    };
  },

  async parseWebhook(request, env): Promise<NormalizedPaymentEvent> {
    const secret = env.DOIT_WEBHOOK_SECRET;
    if (!secret) throw new WebhookVerificationError("DOIT_WEBHOOK_SECRET belum diisi.");

    const rawBody = await request.text();
    if (!(await verifySignature(request.headers.get("PayBridge-Signature"), rawBody, secret))) {
      throw new WebhookVerificationError("Signature webhook doit.id tidak valid.");
    }

    let payload: DoitEvent;
    try {
      payload = JSON.parse(rawBody) as DoitEvent;
    } catch {
      throw new WebhookVerificationError("Body webhook bukan JSON.");
    }
    if (!payload.id || !payload.type) throw new WebhookVerificationError("Webhook tanpa id/type.");

    return {
      eventId: payload.id,
      providerRef: payload.data?.id ?? "",
      type: payload.type,
      status: eventStatus(payload.type),
      amount: payload.data?.amount,
      raw: payload,
    };
  },

  async getStatus(providerRef, env) {
    const apiKey = env.DOIT_API_KEY;
    if (!apiKey) return "pending";
    const response = await doitFetch(`/payments/${encodeURIComponent(providerRef)}`, apiKey);
    if (!response.ok) return "pending";
    const payment = (await response.json()) as DoitPayment;
    return mapStatus(payment.status) ?? "pending";
  },

  async cancel(providerRef, env) {
    const apiKey = env.DOIT_API_KEY;
    if (!apiKey) throw new Error("DOIT_API_KEY belum diisi.");
    const response = await doitFetch(`/payments/${encodeURIComponent(providerRef)}/cancel`, apiKey, {
      method: "POST",
      headers: { "Idempotency-Key": `cancel-${providerRef}` },
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      throw new Error(`doit.id ${response.status}: ${detail}`);
    }
  },
};
