import { useEffect, useState, type FormEvent } from "react";
import { formatRupiah } from "@tokobase/shared";
import { apiFetch, type AdminPayment } from "../api";

function pesan(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function PaymentsPanel() {
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const data = await apiFetch<{ payments: AdminPayment[] }>("/api/v1/admin/payments");
      setPayments(data.payments);
    } catch (err) {
      setError(pesan(err, "Gagal memuat pembayaran."));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function confirm(payment: AdminPayment, amount: number, note: string) {
    setError("");
    setNotice("");
    try {
      const result = await apiFetch<{ status: string }>(`/api/v1/admin/payments/${payment.id}/confirm`, {
        method: "POST",
        body: JSON.stringify({ amount, note: note || undefined }),
      });
      setNotice(`${payment.orderNumber} dikonfirmasi (${result.status}).`);
      await load();
    } catch (err) {
      setError(pesan(err, "Gagal mengonfirmasi pembayaran."));
    }
  }

  return (
    <section className="panel">
      <h2>Pembayaran menunggu konfirmasi</h2>
      <p className="muted">Periksa rekening Anda, lalu konfirmasi jika jumlah diterima sama dengan tagihan.</p>
      {error && <p className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      <table>
        <thead>
          <tr><th>Pesanan</th><th>Pembeli</th><th>Metode</th><th>Tagihan</th><th>Konfirmasi</th></tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <PaymentRow key={payment.id} payment={payment} onConfirm={confirm} />
          ))}
        </tbody>
      </table>
      {payments.length === 0 && <p className="muted">Tidak ada pembayaran pending.</p>}
    </section>
  );
}

function PaymentRow({ payment, onConfirm }: { payment: AdminPayment; onConfirm: (p: AdminPayment, amount: number, note: string) => Promise<void> }) {
  const [amount, setAmount] = useState(String(payment.amount));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await onConfirm(payment, Number(amount), note);
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <td>{payment.orderNumber}</td>
      <td>{payment.customerEmail}</td>
      <td>{payment.method ?? payment.provider}</td>
      <td>{formatRupiah(payment.amount)}</td>
      <td>
        <form className="inline-form" onSubmit={submit}>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" aria-label={`Jumlah diterima ${payment.orderNumber}`} />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan (opsional)" />
          <button type="submit" disabled={busy}>{busy ? "Memproses…" : "Konfirmasi"}</button>
        </form>
      </td>
    </tr>
  );
}
