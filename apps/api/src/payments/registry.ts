import type { PaymentAdapter } from "@tokobase/core/payments";
import type { Env } from "../env";

// Daftarkan adapter pembayaran di sini. Satu file per provider di folder ini.
// Contoh nanti: import { doitAdapter } from "./doit"; lalu tambahkan ke objek di bawah.
export const paymentAdapters: Record<string, PaymentAdapter<Env>> = {};
