/** Kontrak adapter ongkos kirim. Route API memilih adapter; core tidak tahu provider. */

export interface ShippingQuoteInput {
  subtotal: number;
  items: Array<{ variantId: string; quantity: number }>;
  destination?: { city?: string; postalCode?: string; province?: string } | null;
}

export interface ShippingQuote {
  cost: number; // integer rupiah
  label: string;
  metadata?: Record<string, unknown>;
}

export interface ShippingAdapter<Env> {
  readonly id: string;
  readonly displayName: string;
  quote(input: ShippingQuoteInput, env: Env): Promise<ShippingQuote>;
}
