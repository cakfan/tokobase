const apiUrl = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export type Variant = {
  id: string;
  productId: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  reserved: number;
  metadata: Record<string, unknown> | null;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: "draft" | "active" | "archived";
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  variants?: Variant[];
};

export type AdminPayment = {
  id: string;
  orderId: string;
  orderNumber: string;
  customerEmail: string;
  provider: string;
  method: string | null;
  amount: number;
  status: "pending" | "paid" | "failed" | "expired" | "cancelled" | "refunded";
  createdAt: string;
};

export type OrderStatus =
  | "awaiting_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled"
  | "refunded";

export type OrderSummary = {
  id: string;
  number: string;
  status: OrderStatus;
  customerEmail: string;
  total: number;
  createdAt: string;
};

export type OrderDetail = OrderSummary & {
  customerPhone: string | null;
  subtotal: number;
  shippingCost: number;
  discountTotal: number;
  cancelReason: string | null;
  expiresAt: string | null;
  items: Array<{
    id: string;
    sku: string;
    name: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
  payments: Array<{
    id: string;
    provider: string;
    method: string | null;
    amount: number;
    status: string;
    paidAt: string | null;
  }>;
  events: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    actor: string;
    reason: string | null;
    createdAt: string;
  }>;
};

export type SetupStatus = { completed: boolean; hasSettings: boolean };

export type GatewayView = {
  id: string;
  label: string;
  enabled: boolean;
  order: number;
  configured: boolean;
  configKeys: string[];
};

export type SetupConfig = {
  gateways: GatewayView[];
  resendConfigured: boolean;
  shippingFlatRate: number;
  emailProvider: string;
};

export type EventLogEntry = {
  at: string;
  type: string;
  payload: Record<string, unknown>;
};

export type StoreSettings = {
  id: string;
  storeName: string;
  currency: string;
  paymentProvider: string;
  setupCompletedAt: string | null;
  metadata: Record<string, unknown> | null;
};

export const STOREFRONT_URL = import.meta.env.VITE_STOREFRONT_URL ?? "http://localhost:4321";

export function mediaUrl(key: string): string {
  return `${apiUrl}/api/media/${encodeURIComponent(key).replace(/%2F/gi, "/")}`;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body && !isForm ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { message?: string; error?: string }
      | null;
    throw new Error(payload?.message ?? payload?.error ?? `HTTP ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
