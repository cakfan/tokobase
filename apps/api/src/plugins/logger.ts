import type { Plugin } from "@tokobase/core/events";
import type { Env } from "../env";

/** Plugin bawaan kedua: mencatat event di log Worker untuk debugging. */
export const loggerPlugin: Plugin<Env> = {
  name: "logger",
  handle(event) {
    console.info(`[event] ${event.type}`, event);
  },
};
