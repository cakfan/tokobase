import type { EmailAdapter } from "@tokobase/core/notifications";
import type { Env } from "../env";

/** Default lokal: email hanya dicetak di log Worker. */
export const consoleEmailAdapter: EmailAdapter<Env> = {
  id: "console",
  async send(message) {
    console.info(`[email] to=${message.to} subject=${message.subject}\n${message.text}`);
  },
};
