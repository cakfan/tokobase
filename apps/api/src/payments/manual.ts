import { formatRupiah } from "@tokobase/shared";
import { WebhookVerificationError, type PaymentAdapter } from "@tokobase/core/payments";
import type { Env } from "../env";

/** Kode unik 3 digit Turunan dari ID pembayaran, stabil bila checkout diulang dengan ID sama. */
function uniqueCode(paymentId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < paymentId.length; i++) {
    hash ^= paymentId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 900 + 100;
}

export const manualAdapter: PaymentAdapter<Env> = {
  id: "manual",
  displayName: "Transfer bank manual",
  configKeys: ["MANUAL_BANK_NAME", "MANUAL_ACCOUNT_NUMBER", "MANUAL_ACCOUNT_HOLDER"],

  async listMethods() {
    return [{ code: "bank_transfer", label: "Transfer bank" }];
  },

  async createPayment(input, env) {
    const bank = env.MANUAL_BANK_NAME;
    const accountNumber = env.MANUAL_ACCOUNT_NUMBER;
    const accountHolder = env.MANUAL_ACCOUNT_HOLDER;
    if (!bank || !accountNumber || !accountHolder) {
      throw new Error("Konfigurasi rekening pembayaran manual belum diisi.");
    }

    const code = uniqueCode(input.paymentId);
    const amount = input.amount + code;
    return {
      providerRef: null, // transfer bank tidak punya ID transaksi di sistem kami
      amount,
      instructions: {
        bank,
        accountNumber,
        accountHolder,
        uniqueCode: code,
        amountLabel: formatRupiah(amount),
        note: `Transfer tepat ${formatRupiah(amount)} (termasuk kode unik ${code}) dan konfirmasi dari halaman admin.`,
      },
    };
  },

  async parseWebhook() {
    // Manual tidak punya webhook; konfirmasi dilakukan admin di endpoint /admin/payments/:id/confirm.
    throw new WebhookVerificationError("Adapter manual tidak memproses webhook.");
  },
};
