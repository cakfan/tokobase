import { useEffect, useState, type FormEvent } from "react";
import { apiFetch, type SetupConfig } from "../api";

const LANGKAH = ["Identitas toko", "Pembayaran", "Ongkir & email", "Selesai"];

function pesan(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function SetupWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const [storeName, setStoreName] = useState("");
  const [paymentProvider, setPaymentProvider] = useState("manual");
  const [config, setConfig] = useState<SetupConfig | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadConfig() {
    try {
      setConfig(await apiFetch<SetupConfig>("/api/v1/setup/config"));
    } catch (err) {
      setError(pesan(err, "Gagal memuat konfigurasi lingkungan."));
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/v1/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ storeName, currency: "IDR", paymentProvider }),
      });
      onComplete();
    } catch (err) {
      setError(pesan(err, "Gagal menyimpan pengaturan."));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void loadConfig();
  }, []);

  return (
    <main className="auth-shell">
      <form className="auth-card wizard" onSubmit={save}>
        <h1>Menyiapkan toko</h1>
        <p className="muted">Lengkapi pengaturan dasar sebelum menjual.</p>

        <ol className="wizard-steps">
          {LANGKAH.map((label, index) => (
            <li key={label} className={index === step ? "active" : index < step ? "done" : ""}>
              {index + 1}. {label}
            </li>
          ))}
        </ol>

        {error && <p className="error">{error}</p>}

        {step === 0 && (
          <div className="form">
            <label>
              Nama toko
              <input value={storeName} onChange={(e) => setStoreName(e.target.value)} required maxLength={120} placeholder="Toko Anda" />
            </label>
            <label>
              Mata uang
              <input value="IDR" readOnly />
            </label>
            <p className="muted">Semua harga disimpan sebagai integer rupiah.</p>
            <button type="button" onClick={() => setStep(1)} disabled={!storeName.trim()}>Lanjut</button>
          </div>
        )}

        {step === 1 && (
          <div className="form">
            <label>
              Provider pembayaran utama
              <select value={paymentProvider} onChange={(e) => setPaymentProvider(e.target.value)}>
                <option value="manual">Transfer bank manual</option>
                <option value="doit">doit.id (QRIS / VA)</option>
              </select>
            </label>
            <p className="muted">
              {config?.manualBankConfigured
                ? "Rekening transfer manual sudah terkonfigurasi."
                : "Rekening transfer manual belum diisi lewat variabel lingkungan."}
            </p>
            <p className="muted">
              {config?.doitConfigured
                ? "Kredensial doit.id sudah terkonfigurasi."
                : "Untuk doit.id, isi DOIT_API_KEY dan DOIT_WEBHOOK_SECRET di deployment."}
            </p>
            <div className="row-actions">
              <button type="button" className="ghost" onClick={() => setStep(0)}>Kembali</button>
              <button type="button" onClick={() => setStep(2)}>Lanjut</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="form">
            <p>Ongkos kirim tetap: <strong>{config?.shippingFlatRate ?? 0} rupiah</strong></p>
            <p>
              Email: <strong>{config?.emailProvider ?? "console"}</strong>
              {config?.emailProvider === "resend"
                ? config?.resendConfigured ? " (aktif)" : " (kredensial belum diisi)"
                : " (cetak di log saat lokal)"}
            </p>
            <p className="muted">Rahasia tidak disimpan di database; atur lewat `wrangler secret put` atau `.dev.vars`.</p>
            <div className="row-actions">
              <button type="button" className="ghost" onClick={() => setStep(1)}>Kembali</button>
              <button type="button" onClick={() => setStep(3)}>Lanjut</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="form">
            <p>Siap membuka toko <strong>{storeName}</strong> dengan pembayaran <strong>{paymentProvider}</strong>.</p>
            <div className="row-actions">
              <button type="button" className="ghost" onClick={() => setStep(2)}>Kembali</button>
              <button type="submit" disabled={busy}>{busy ? "Menyimpan…" : "Selesaikan setup"}</button>
            </div>
          </div>
        )}
      </form>
    </main>
  );
}
