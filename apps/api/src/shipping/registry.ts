import type { ShippingAdapter } from "@tokobase/core/shipping";
import type { Env } from "../env";
import { flatShippingAdapter } from "./flat";

export const shippingAdapters: Record<string, ShippingAdapter<Env>> = {
  flat: flatShippingAdapter,
};
