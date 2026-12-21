import type { PaymentAdapter } from "@tokobase/core/payments";
import type { Env } from "../env";

// Daftarkan adapter pembayaran di sini. Satu file per provider di folder ini.
import { manualAdapter } from "./manual";

export const paymentAdapters: Record<string, PaymentAdapter<Env>> = {
  manual: manualAdapter,
};
