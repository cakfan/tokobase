import type { PaymentAdapter } from "@tokobase/core/payments";
import type { Env } from "../env";

// Daftarkan adapter pembayaran di sini. Satu file per provider di folder ini.
import { manualAdapter } from "./manual";
import { doitAdapter } from "./doit";
import { midtransAdapter } from "./midtrans";

export const paymentAdapters: Record<string, PaymentAdapter<Env>> = {
  manual: manualAdapter,
  doit: doitAdapter,
  midtrans: midtransAdapter,
};
