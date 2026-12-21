import { eq } from "drizzle-orm";
import { createDb, schema } from "@tokobase/db";
import type { DomainEvent, Plugin } from "@tokobase/core/events";
import type { Env } from "../env";

export type EventLogEntry = {
  at: string;
  type: DomainEvent["type"];
  payload: Record<string, unknown>;
};

export const MAX_EVENT_LOG = 100;

/** Plugin bawaan: menyimpan event terakhir di metadata toko untuk ditampilkan di admin. */
export const eventLogPlugin: Plugin<Env> = {
  name: "event-log",

  async handle(event, env) {
    const db = createDb(env.DB);
    const [row] = await db
      .select({ metadata: schema.storeSettings.metadata })
      .from(schema.storeSettings)
      .where(eq(schema.storeSettings.id, "store"))
      .limit(1);

    const raw = row?.metadata?.eventLog;
    const previous: EventLogEntry[] = Array.isArray(raw) ? (raw as EventLogEntry[]) : [];
    const entry: EventLogEntry = {
      at: new Date().toISOString(),
      type: event.type,
      payload: { ...event },
    };
    const eventLog = [entry, ...previous].slice(0, MAX_EVENT_LOG);
    const metadata = { ...(row?.metadata ?? {}), eventLog };
    const now = new Date();

    await db
      .insert(schema.storeSettings)
      .values({ id: "store", storeName: "Toko Anda", metadata, createdAt: now, updatedAt: now })
      .onConflictDoUpdate({ target: schema.storeSettings.id, set: { metadata, updatedAt: now } });
  },
};
