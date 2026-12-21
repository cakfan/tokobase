import { useEffect, useState } from "react";
import { apiFetch, type GatewayView } from "../api";

function pesan(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function PaymentGatewaysPanel() {
  const [gateways, setGateways] = useState<GatewayView[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const data = await apiFetch<{ gateways: GatewayView[] }>("/api/v1/admin/payment-gateways");
      setGateways(data.gateways);
    } catch (err) {
      setError(pesan(err, "Gagal memuat gateway."));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await apiFetch<{ gateways: GatewayView[] }>("/api/v1/admin/payment-gateways", {
        method: "PUT",
        body: JSON.stringify({
          gateways: gateways.map((item, index) => ({
            id: item.id,
            enabled: item.enabled,
            order: index,
          })),
        }),
      });
      setGateways(result.gateways);
      setNotice("Gateway tersimpan.");
    } catch (err) {
      setError(pesan(err, "Gagal menyimpan gateway."));
    } finally {
      setBusy(false);
    }
  }

  function toggle(id: string) {
    setGateways((current) =>
      current.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)),
    );
  }

  function move(index: number, direction: -1 | 1) {
    const next = [...gateways];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    setGateways(next);
  }

  return (
    <section className="panel">
      <h2>Gateway pembayaran</h2>
      <p className="muted">Aktifkan satu atau beberapa gateway. Pembeli melihat metode dari gateway yang aktif.</p>
      {error && <p className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      <div className="theme-editor-list">
        {gateways.map((gateway, index) => (
          <article key={gateway.id} className="theme-section-card">
            <div className="panel-header">
              <label className="variant">
                <span><input type="checkbox" checked={gateway.enabled} onChange={() => toggle(gateway.id)} /> {gateway.label}</span>
                <small className="muted">{gateway.configured ? "kredensial siap" : "belum dikonfigurasi"}</small>
              </label>
              <div className="row-actions">
                <button type="button" className="ghost" onClick={() => move(index, -1)} disabled={index === 0}>↑</button>
                <button type="button" className="ghost" onClick={() => move(index, 1)} disabled={index === gateways.length - 1}>↓</button>
              </div>
            </div>
            <p className="muted">Variabel yang dibutuhkan: {gateway.configKeys.join(", ") || "tidak ada"}</p>
          </article>
        ))}
      </div>
      <p><button type="button" className="primary" onClick={() => void save()} disabled={busy}>{busy ? "Menyimpan…" : "Simpan gateway"}</button></p>
    </section>
  );
}
