import { createAuthClient } from "better-auth/react";
import { adminClient, twoFactorClient } from "better-auth/client/plugins";

const apiUrl = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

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
