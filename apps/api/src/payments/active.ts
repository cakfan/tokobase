import { eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import { paymentGatewaysSchema, type PaymentGatewayConfig } from "@tokobase/shared";
import type { Env } from "../env";
import type { PaymentAdapter } from "@tokobase/core/payments";
import { paymentAdapters } from "./registry";

export const DEFAULT_GATEWAYS: PaymentGatewayConfig[] = [
  { id: "manual", enabled: true, order: 0 },
  { id: "doit", enabled: false, order: 1 },
  { id: "midtrans", enabled: false, order: 2 },
];

export type GatewayView = PaymentGatewayConfig & {
  label: string;
  configured: boolean;
  configKeys: string[];
};

async function readConfig(env: Env): Promise<PaymentGatewayConfig[]> {
  const [row] = await createDb(env.DB)
    .select({ metadata: schema.storeSettings.metadata })
    .from(schema.storeSettings)
    .where(eq(schema.storeSettings.id, "store"))
    .limit(1);
  const parsed = paymentGatewaysSchema.safeParse(row?.metadata?.paymentGateways);
  const gateways = parsed.success ? parsed.data.gateways : DEFAULT_GATEWAYS;
  return gateways.filter((item) => paymentAdapters[item.id]).sort((a, b) => a.order - b.order);
}

export async function gatewayViews(env: Env): Promise<GatewayView[]> {
  const configs = await readConfig(env);
  return configs.map((item) => {
    const adapter: PaymentAdapter<Env> | undefined = paymentAdapters[item.id];
    const configKeys = [...(adapter?.configKeys ?? [])];
    return {
      ...item,
      label: adapter?.displayName ?? item.id,
      configKeys,
      configured: configKeys.every((key) => Boolean((env as unknown as Record<string, unknown>)[key])),
    };
  });
}

export async function activeAdapters(env: Env): Promise<PaymentAdapter<Env>[]> {
  const configs = await readConfig(env);
  return configs.filter((item) => item.enabled).map((item) => paymentAdapters[item.id]!);
}

export async function isProviderEnabled(env: Env, providerId: string): Promise<boolean> {
  return (await activeAdapters(env)).some((adapter) => adapter.id === providerId);
}

export async function writeGatewayConfigs(env: Env, gateways: PaymentGatewayConfig[]): Promise<void> {
  const db = createDb(env.DB);
  const [row] = await db
    .select({ metadata: schema.storeSettings.metadata })
    .from(schema.storeSettings)
    .where(eq(schema.storeSettings.id, "store"))
    .limit(1);
  const metadata = { ...(row?.metadata ?? {}), paymentGateways: { gateways } };
  const now = new Date();
  await db
    .insert(schema.storeSettings)
    .values({ id: "store", storeName: "Toko Anda", metadata, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: schema.storeSettings.id, set: { metadata, updatedAt: now } });
}
