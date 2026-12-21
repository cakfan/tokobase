import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { admin, twoFactor } from "better-auth/plugins";
import { createDb, schema } from "@tokobase/db";
import type { Env } from "./env";
import { emailAdapter } from "./email/registry";

function trustedOrigins(env: Env): string[] {
  const configured = env.ADMIN_ORIGINS?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return configured?.length ? configured : ["http://localhost:5173"];
}

/**
 * Better Auth dibuat per-request karena D1 terikat pada binding `env.DB`.
 * Jangan memindahkan instance ini ke module scope.
 */
export function createAuth(env: Env) {
  return betterAuth({
    appName: "Tokobase",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: trustedOrigins(env),
    database: drizzleAdapter(createDb(env.DB), {
      provider: "sqlite",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        twoFactor: schema.twoFactor,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await emailAdapter(env).send(
          {
            to: user.email,
            subject: "Reset kata sandi Tokobase",
            text: `Gunakan tautan ini untuk mengganti kata sandi Anda: ${url}`,
          },
          env,
        );
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    plugins: [
      // Akun pertama yang mendaftar adalah pemilik toko, jadi role default admin.
      admin({ defaultRole: "admin" }),
      twoFactor({ issuer: "Tokobase" }),
    ],
    rateLimit: { enabled: true },
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      useSecureCookies: env.BETTER_AUTH_URL?.startsWith("https://") ?? false,
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
export type AuthSession = Auth["$Infer"]["Session"];

export async function getAuthSession(env: Env, headers: Headers) {
  return createAuth(env).api.getSession({ headers });
}
