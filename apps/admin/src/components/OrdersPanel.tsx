import { useEffect, useState, type FormEvent } from "react";
import { formatRupiah } from "@tokobase/shared";
import { apiFetch, type OrderDetail, type OrderStatus, type OrderSummary } from "../api";

const LABELS: Record<OrderStatus, string> = {
  awaiting_payment: "menunggu bayar",
  paid: "dibayar",
  processing: "diproses",
  shipped: "dikirim",
  completed: "selesai",
  cancelled: "dibatalkan",
  refunded: "dikembalikan",
};

function pesan(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function tanggal(value: string | null): string {
  return value ? new Date(value).toLocaleString("id-ID") : "-";
}

export function OrdersPanel() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [filter, setFilter] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [transitions, setTransitions] = useState<OrderStatus[]>([]);
  const [target, setTarget] = useState<OrderStatus | "">("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadList() {
    try {
      const query = filter ? `?status=${encodeURIComponent(filter)}` : "";
      const data = await apiFetch<{ orders: OrderSummary[] }>(`/api/v1/admin/orders${query}`);
      setOrders(data.orders);
    } catch (err) {
      setError(pesan(err, "Gagal memuat pesanan."));
    }
  }

  async function select(id: string) {
    setSelectedId(id);
    setError("");
    setNotice("");
    setTarget("");
    setReason("");
    try {
      const [found, next] = await Promise.all([
        apiFetch<{ order: OrderDetail }>(`/api/v1/admin/orders/${id}`),
        apiFetch<{ transitions: OrderStatus[] }>(`/api/v1/admin/orders/${id}/transitions`),
      ]);
      setDetail(found.order);
      setTransitions(next.transitions);
      setTarget(next.transitions[0] ?? "");
    } catch (err) {
      setError(pesan(err, "Gagal memuat detail pesanan."));
    }
  }

  async function changeStatus(event: FormEvent) {
    event.preventDefault();
    if (!detail || !target) return;
    setError("");
    setNotice("");
    try {
      await apiFetch(`/api/v1/admin/orders/${detail.id}/status`, {
        method: "POST",
        body: JSON.stringify({ status: target, reason: reason || undefined }),
      });
      setNotice(`Status diubah menjadi ${LABELS[target]}.`);
      await Promise.all([select(detail.id), loadList()]);
    } catch (err) {
      setError(pesan(err, "Gagal mengubah status."));
    }
  }

  useEffect(() => {
    void loadList();
  }, [filter]);

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Pesanan</h2>
          <p className="muted">Lihat pesanan dan ubah status lewat aturan state machine.</p>
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter status">
          <option value="">Semua status</option>
          {Object.entries(LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      <table>
        <thead>
          <tr><th>Nomor</th><th>Pembeli</th><th>Status</th><th>Total</th><th>Tanggal</th></tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <button type="button" className="link" onClick={() => void select(order.id)}>
                  {order.number}
                </button>
              </td>
              <td>{order.customerEmail}</td>
              <td>{LABELS[order.status]}</td>
              <td>{formatRupiah(order.total)}</td>
              <td>{tanggal(order.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {orders.length === 0 && <p className="muted">Belum ada pesanan.</p>}

      {detail && selectedId === detail.id && (
        <div className="order-detail">
          <h3>{detail.number}</h3>
          <p className="muted">
            {detail.customerEmail} · {detail.customerPhone ?? "tanpa telepon"} · dibuat {tanggal(detail.createdAt)}
          </p>

          <h4>Item</h4>
          <table>
            <thead><tr><th>SKU</th><th>Nama</th><th>Qty</th><th>Harga satuan</th><th>Subtotal</th></tr></thead>
            <tbody>
              {detail.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.sku}</td><td>{item.name}</td><td>{item.quantity}</td>
                  <td>{formatRupiah(item.unitPrice)}</td><td>{formatRupiah(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p><strong>Total: {formatRupiah(detail.total)}</strong></p>
          {detail.cancelReason && <p className="muted">Alasan pembatalan: {detail.cancelReason}</p>}

          <h4>Pembayaran</h4>
          <table>
            <thead><tr><th>Provider</th><th>Metode</th><th>Jumlah</th><th>Status</th><th>Dibayar</th></tr></thead>
            <tbody>
              {detail.payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.provider}</td><td>{payment.method ?? "-"}</td>
                  <td>{formatRupiah(payment.amount)}</td><td>{payment.status}</td>
                  <td>{tanggal(payment.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h4>Riwayat status</h4>
          <ul className="timeline">
            {detail.events.map((event) => (
              <li key={event.id}>
                {event.fromStatus ?? "—"} → <strong>{event.toStatus}</strong> · {event.actor} · {tanggal(event.createdAt)}
                {event.reason && <span className="muted"> — {event.reason}</span>}
              </li>
            ))}
          </ul>

          <h4>Ubah status</h4>
          {transitions.length === 0 ? (
            <p className="muted">Status ini sudah akhir; tidak ada transisi lanjutan.</p>
          ) : (
            <form className="form" onSubmit={changeStatus}>
              <label>
                Status tujuan
                <select value={target} onChange={(e) => setTarget(e.target.value as OrderStatus)}>
                  {transitions.map((status) => (
                    <option key={status} value={status}>{LABELS[status]}</option>
                  ))}
                </select>
              </label>
              <label>
                Alasan / catatan (opsional)
                <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
              </label>
              <button type="submit">Simpan status</button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
