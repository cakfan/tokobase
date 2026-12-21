import { useEffect, useState, type FormEvent } from "react";
import { authClient, type SessionUser } from "../auth-client";
import { ProductsPanel } from "./ProductsPanel";
import { PaymentsPanel } from "./PaymentsPanel";
import { OrdersPanel } from "./OrdersPanel";
import { ThemeEditor } from "./ThemeEditor";
import { EventsPanel } from "./EventsPanel";
import { PaymentGatewaysPanel } from "./PaymentGatewaysPanel";

type Tab = "ringkasan" | "produk" | "pesanan" | "pembayaran" | "gateway" | "tema" | "event" | "pengguna" | "keamanan";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  banned?: boolean | null;
  twoFactorEnabled?: boolean | null;
};

function pesan(error: { message?: string } | null | undefined, fallback: string) {
  return error?.message ?? fallback;
}

export function Dashboard({ user, onSignOut }: { user: SessionUser; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>("ringkasan");

  return (
    <div className="app-shell">
      <header className="topbar">
        <img src="/logo.svg" alt="Tokobase" className="topbar-logo" />
        <span className="topbar-title">Admin</span>
        <span className="spacer" />
        <span className="muted">{user.email}</span>
        <button type="button" className="ghost" onClick={onSignOut}>
          Keluar
        </button>
      </header>

      <nav className="tabs" aria-label="Navigasi admin">
        <button type="button" className={tab === "ringkasan" ? "active" : ""} onClick={() => setTab("ringkasan")}>
          Ringkasan
        </button>
        <button type="button" className={tab === "produk" ? "active" : ""} onClick={() => setTab("produk")}>
          Produk
        </button>
        <button type="button" className={tab === "pesanan" ? "active" : ""} onClick={() => setTab("pesanan")}>
          Pesanan
        </button>
        <button type="button" className={tab === "pembayaran" ? "active" : ""} onClick={() => setTab("pembayaran")}>
          Pembayaran
        </button>
        <button type="button" className={tab === "gateway" ? "active" : ""} onClick={() => setTab("gateway")}>
          Gateway
        </button>
        <button type="button" className={tab === "tema" ? "active" : ""} onClick={() => setTab("tema")}>
          Tema
        </button>
        <button type="button" className={tab === "event" ? "active" : ""} onClick={() => setTab("event")}>
          Event
        </button>
        <button type="button" className={tab === "pengguna" ? "active" : ""} onClick={() => setTab("pengguna")}>
          Pengguna
        </button>
        <button type="button" className={tab === "keamanan" ? "active" : ""} onClick={() => setTab("keamanan")}>
          Keamanan
        </button>
      </nav>

      <main className="content">
        {tab === "ringkasan" && (
          <section className="panel">
            <h2>Selamat datang, {user.name}</h2>
            <p className="muted">Akun Anda berperan sebagai {user.role ?? "admin"}.</p>
            <p>
              Langkah berikutnya: checkout dan kelola pesanan. Lihat <code>docs/roadmap.md</code> untuk urutan pengerjaan.
            </p>
          </section>
        )}
        {tab === "produk" && <ProductsPanel />}
        {tab === "pesanan" && <OrdersPanel />}
        {tab === "pembayaran" && <PaymentsPanel />}
        {tab === "gateway" && <PaymentGatewaysPanel />}
        {tab === "tema" && <ThemeEditor />}
        {tab === "event" && <EventsPanel />}
        {tab === "pengguna" && <UsersPanel />}
        {tab === "keamanan" && <SecurityPanel initialEnabled={user.twoFactorEnabled === true} />}
      </main>
    </div>
  );
}

function UsersPanel() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");

  async function load() {
    const { data, error } = await authClient.admin.listUsers({ query: { limit: 100 } });
    if (error) setError(pesan(error, "Gagal memuat pengguna."));
    else setUsers((data?.users ?? []) as AdminUser[]);
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    setError("");
    const { error } = await authClient.admin.createUser({ name, email, password, role });
    if (error) setError(pesan(error, "Gagal membuat pengguna."));
    else {
      setName("");
      setEmail("");
      setPassword("");
      await load();
    }
  }

  async function toggleBan(item: AdminUser) {
    setError("");
    const { error } = item.banned
      ? await authClient.admin.unbanUser({ userId: item.id })
      : await authClient.admin.banUser({ userId: item.id });
    if (error) setError(pesan(error, "Gagal mengubah status pengguna."));
    else await load();
  }

  return (
    <section className="panel">
      <h2>Pengguna</h2>
      <p className="muted">Tambah admin lain atau kelola akses ke toko ini.</p>
      {error && <p className="error">{error}</p>}

      <form className="inline-form" onSubmit={create}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama" required />
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Kata sandi"
          minLength={8}
          required
        />
        <select value={role} onChange={(e) => setRole(e.target.value as "user" | "admin")}>
          <option value="user">user</option>
          <option value="admin">admin</option>
        </select>
        <button type="submit">Tambah</button>
      </form>

      <table>
        <thead>
          <tr>
            <th>Nama</th>
            <th>Email</th>
            <th>Peran</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {users.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{item.email}</td>
              <td>{item.role ?? "-"}</td>
              <td>{item.banned ? "diblokir" : "aktif"}</td>
              <td>
                <button type="button" className="ghost" onClick={() => void toggleBan(item)}>
                  {item.banned ? "Aktifkan" : "Blokir"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function SecurityPanel({ initialEnabled }: { initialEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ uri: string; codes: string[] } | null>(null);
  const [error, setError] = useState("");

  async function enable(event: FormEvent) {
    event.preventDefault();
    setError("");
    const { data, error } = await authClient.twoFactor.enable({ password, method: "totp" });
    if (error) setError(pesan(error, "Gagal mengaktifkan 2FA."));
    else if (data?.method === "totp") setSetup({ uri: data.totpURI, codes: data.backupCodes });
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setError("");
    const { error } = await authClient.twoFactor.verifyTotp({ code, trustDevice: true });
    if (error) setError(pesan(error, "Kode tidak valid."));
    else {
      setEnabled(true);
      setSetup(null);
      setCode("");
      setPassword("");
    }
  }

  async function disable() {
    setError("");
    const { error } = await authClient.twoFactor.disable({ password });
    if (error) setError(pesan(error, "Gagal menonaktifkan 2FA."));
    else {
      setEnabled(false);
      setPassword("");
    }
  }

  return (
    <section className="panel">
      <h2>Keamanan</h2>
      <p className="muted">
        Status 2FA: <strong>{enabled ? "aktif" : "nonaktif"}</strong>
      </p>
      {error && <p className="error">{error}</p>}

      {!enabled && !setup && (
        <form className="form" onSubmit={enable}>
          <label>
            Kata sandi
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <button type="submit">Aktifkan 2FA</button>
        </form>
      )}

      {!enabled && setup && (
        <div className="form">
          <p>Scan URI berikut dengan aplikasi authenticator, lalu masukkan kode enam digit.</p>
          <code className="uri">{setup.uri}</code>
          <p className="muted">Simpan kode cadangan ini di tempat aman:</p>
          <code className="uri">{setup.codes.join(" ")}</code>
          <form className="form" onSubmit={verify}>
            <label>
              Kode TOTP
              <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} required />
            </label>
            <button type="submit">Verifikasi</button>
          </form>
        </div>
      )}

      {enabled && (
        <form className="form" onSubmit={(e) => { e.preventDefault(); void disable(); }}>
          <label>
            Kata sandi untuk menonaktifkan
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <button type="submit" className="danger">Nonaktifkan 2FA</button>
        </form>
      )}
    </section>
  );
}
