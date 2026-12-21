import { useEffect, useState } from "react";
import { authClient, TWO_FACTOR_REQUIRED } from "./auth-client";
import { AuthScreen } from "./components/AuthScreen";
import { Dashboard } from "./components/Dashboard";

export function App() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);

  useEffect(() => {
    const handler = () => setTwoFactorRequired(true);
    window.addEventListener(TWO_FACTOR_REQUIRED, handler);
    return () => window.removeEventListener(TWO_FACTOR_REQUIRED, handler);
  }, []);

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
