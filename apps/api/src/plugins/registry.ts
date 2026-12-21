import { emitEvents, type DomainEvent, type Plugin } from "@tokobase/core/events";
import type { Env } from "../env";
import { eventLogPlugin } from "./event-log";
import { loggerPlugin } from "./logger";

/** Daftar plugin. Tambahkan plugin baru di sini, satu file per plugin. */
export const plugins: readonly Plugin<Env>[] = [eventLogPlugin, loggerPlugin];

export function dispatchEvent(env: Env, event: DomainEvent): Promise<void> {
  return emitEvents(env, event, plugins);
}
