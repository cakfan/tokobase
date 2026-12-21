import { createAuthClient } from "better-auth/react";
import { adminClient, twoFactorClient } from "better-auth/client/plugins";

// Better Auth menolak base URL relatif. Tanpa VITE_API_URL, pakai origin halaman
// (Vite proxy meneruskan /api ke Worker saat dev).
const apiUrl = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "") || window.location.origin;

export const TWO_FACTOR_REQUIRED = "tokobase:two-factor-required";

export const authClient = createAuthClient({
  baseURL: `${apiUrl}/api/auth`,
  plugins: [
    adminClient(),
    twoFactorClient({
      onTwoFactorRedirect: () => {
        window.dispatchEvent(new Event(TWO_FACTOR_REQUIRED));
      },
    }),
  ],
});

export type SessionUser = (typeof authClient.$Infer.Session)["user"];
