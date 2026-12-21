import type { OrderStatus, PaymentStatus } from "@tokobase/db/schema";

// Aturan transisi status hanya ada di file ini.
// Semua kode lain (API, admin, webhook, cron) harus memanggil canTransition / assertTransition
// dan tidak pernah menulis status langsung tanpa melewatinya.

type Transitions<S extends string> = Record<S, readonly S[]>;

export const ORDER_TRANSITIONS: Transitions<OrderStatus> = {
  awaiting_payment: ["paid", "cancelled"],
  paid: ["processing", "refunded", "cancelled"],
  processing: ["shipped", "refunded", "cancelled"],
  shipped: ["completed", "refunded"],
  completed: ["refunded"],
  cancelled: [], // terminal
  refunded: [], // terminal
};

export const PAYMENT_TRANSITIONS: Transitions<PaymentStatus> = {
  pending: ["paid", "failed", "expired", "cancelled"],
  paid: ["refunded"],
  failed: [],
  expired: [],
  cancelled: [],
  refunded: [],
};

export class InvalidTransitionError extends Error {
  constructor(
    public readonly kind: "order" | "payment",
    public readonly from: string,
    public readonly to: string,
  ) {
    super(`Transisi ${kind} tidak valid: ${from} -> ${to}`);
    this.name = "InvalidTransitionError";
  }
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  return PAYMENT_TRANSITIONS[from].includes(to);
}

export function assertOrderTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransitionOrder(from, to)) throw new InvalidTransitionError("order", from, to);
}

export function assertPaymentTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransitionPayment(from, to)) throw new InvalidTransitionError("payment", from, to);
}

export const isTerminalOrder = (s: OrderStatus) => ORDER_TRANSITIONS[s].length === 0;
export const isTerminalPayment = (s: PaymentStatus) => PAYMENT_TRANSITIONS[s].length === 0;
