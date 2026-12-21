import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "../auth-client";

type Mode = "sign-in" | "sign-up" | "forgot" | "reset" | "two-factor";

type Props = {
  forcedTwoFactor?: boolean;
  onTwoFactorVerified?: () => void;
};

function pesan(error: { message?: string } | null | undefined, fallback: string) {
  return error?.message ?? fallback;
}

export function AuthScreen({ forcedTwoFactor, onTwoFactorVerified }: Props) {
  const [mode, setMode] = useState<Mode>(forcedTwoFactor ? "two-factor" : "sign-in");
  const [signUpOpen, setSignUpOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get("token") ?? "");

  useEffect(() => {
    if (forcedTwoFactor) setMode("two-factor");
  }, [forcedTwoFactor]);

  useEffect(() => {
    const url = new URLSearchParams(window.location.search);
    if (url.get("mode") === "reset") setMode("reset");
    fetch("/api/v1/auth/status")
      .then((r) => (r.ok ? r.json() : { signUpOpen: false }))
      .then((d: { signUpOpen?: boolean }) => setSignUpOpen(d.signUpOpen === true))
      .catch(() => setSignUpOpen(false));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (mode === "sign-in") {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) setError(pesan(error, "Gagal masuk."));
      } else if (mode === "sign-up") {
        const { error } = await authClient.signUp.email({ name, email, password });
        if (error) setError(pesan(error, "Gagal membuat akun."));
      } else if (mode === "forgot") {
        const redirectTo = `${window.location.origin}${window.location.pathname}?mode=reset`;
        const { error } = await authClient.requestPasswordReset({ email, redirectTo });
        if (error) setError(pesan(error, "Gagal meminta reset kata sandi."));
        else setNotice("Permintaan dikirim. Saat ini tautan reset hanya dicetak di log Worker (mode dev).");
      } else if (mode === "reset") {
        if (!resetToken) {
          setError("Tautan reset tidak valid.");
          return;
        }
        const { error } = await authClient.resetPassword({ newPassword: password, token: resetToken });
        if (error) setError(pesan(error, "Gagal mengganti kata sandi."));
        else {
          setNotice("Kata sandi berhasil diganti. Silakan masuk lagi.");
          setMode("sign-in");
          setPassword("");
          window.history.replaceState({}, "", window.location.pathname);
        }
      } else if (mode === "two-factor") {
        const { error } = await authClient.twoFactor.verifyTotp({ code, trustDevice: true });
        if (error) setError(pesan(error, "Kode TOTP tidak valid."));
        else onTwoFactorVerified?.();
      }
    } finally {
      setBusy(false);
    }
  }

  function changeMode(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
  }

  const judul: Record<Mode, string> = {
    "sign-in": "Masuk ke admin",
    "sign-up": "Buat akun admin",
    forgot: "Lupa kata sandi",
    reset: "Kata sandi baru",
    "two-factor": "Verifikasi dua faktor",
  };

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <img src="/logo.svg" alt="Tokobase" className="auth-logo" />
          <p className="muted">Kelola toko Anda</p>
        </div>
        <h1>{judul[mode]}</h1>

        {mode === "two-factor" && (
          <p className="muted">Masukkan kode enam digit dari aplikasi authenticator Anda.</p>
        )}
        {mode === "forgot" && (
          <p className="muted">Kami akan mengirim tautan untuk mengganti kata sandi.</p>
        )}

        <form onSubmit={submit} className="form">
          {mode === "sign-up" && (
            <label>
              Nama
              <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
            </label>
          )}

          {(mode === "sign-in" || mode === "sign-up" || mode === "forgot") && (
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </label>
          )}

          {(mode === "sign-in" || mode === "sign-up" || mode === "reset") && (
            <label>
              Kata sandi
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              />
            </label>
          )}

          {mode === "two-factor" && (
            <label>
              Kode TOTP
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                autoComplete="one-time-code"
              />
            </label>
          )}

          {error && <p className="error">{error}</p>}
          {notice && <p className="notice">{notice}</p>}

          <button type="submit" disabled={busy}>
            {busy ? "Memproses…" : mode === "sign-in" ? "Masuk" : mode === "sign-up" ? "Daftar" : mode === "forgot" ? "Kirim tautan" : mode === "reset" ? "Simpan kata sandi" : "Verifikasi"}
          </button>
        </form>

        <div className="auth-links">
          {mode === "sign-in" && (
            <>
              <button type="button" className="link" onClick={() => changeMode("forgot")}>
                Lupa kata sandi?
              </button>
              {signUpOpen && (
                <button type="button" className="link" onClick={() => changeMode("sign-up")}>
                  Belum punya akun? Daftar
                </button>
              )}
            </>
          )}
          {(mode === "sign-up" || mode === "forgot" || mode === "reset") && (
            <button type="button" className="link" onClick={() => changeMode("sign-in")}>
              Kembali ke masuk
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
