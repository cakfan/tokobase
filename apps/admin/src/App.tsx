import { useEffect, useState } from "react";
import { authClient, TWO_FACTOR_REQUIRED } from "./auth-client";
import { AuthScreen } from "./components/AuthScreen";
import { Dashboard } from "./components/Dashboard";
import { SetupWizard } from "./components/SetupWizard";
import { apiFetch, type SetupStatus } from "./api";

export function App() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [setupStatus, setSetupStatus] = useState<SetupStatus | null>(null);

  useEffect(() => {
    const handler = () => setTwoFactorRequired(true);
    window.addEventListener(TWO_FACTOR_REQUIRED, handler);
    return () => window.removeEventListener(TWO_FACTOR_REQUIRED, handler);
  }, []);

  useEffect(() => {
    if (!session) return;
    apiFetch<SetupStatus>("/api/v1/setup/status")
      .then(setSetupStatus)
      .catch(() => setSetupStatus({ completed: true, hasSettings: true }));
  }, [session]);

  if (isPending) {
    return (
      <main className="auth-shell">
        <p className="muted">Memuat sesi…</p>
      </main>
    );
  }

  if (!session || twoFactorRequired) {
    return (
      <AuthScreen
        forcedTwoFactor={twoFactorRequired}
        onTwoFactorVerified={() => {
          setTwoFactorRequired(false);
          void refetch();
        }}
      />
    );
  }

  if (session && !setupStatus) {
    return (
      <main className="auth-shell">
        <p className="muted">Memeriksa status setup…</p>
      </main>
    );
  }

  if (session && setupStatus && !setupStatus.completed) {
    return <SetupWizard onComplete={() => setSetupStatus({ completed: true, hasSettings: true })} />;
  }

  return (
    <Dashboard
      user={session.user}
      onSignOut={async () => {
        await authClient.signOut();
        window.location.reload();
      }}
    />
  );
}
