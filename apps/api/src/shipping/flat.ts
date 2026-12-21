import { assertRupiah } from "@tokobase/shared";
import type { ShippingAdapter } from "@tokobase/core/shipping";
import type { Env } from "../env";

/** Ongkos kirim tetap per pesanan; nol bila subtotal mencapai batas gratis. */
export const flatShippingAdapter: ShippingAdapter<Env> = {
  id: "flat",
  displayName: "Ongkos kirim tetap",

  async quote(input, env) {
    const rate = assertRupiah(Number(env.SHIPPING_FLAT_RATE ?? 0));
    const threshold = assertRupiah(Number(env.SHIPPING_FREE_THRESHOLD ?? 0));
    const free = threshold > 0 && input.subtotal >= threshold;
    return {
      cost: free ? 0 : rate,
      label: free ? "Gratis ongkos kirim" : "Ongkos kirim tetap",
      metadata: { freeThreshold: threshold, destination: input.destination ?? null },
    };
  },
};
