import type { EmailAdapter } from "@tokobase/core/notifications";
import type { Env } from "../env";
import { consoleEmailAdapter } from "./console";
import { resendEmailAdapter } from "./resend";

export function emailAdapter(env: Env): EmailAdapter<Env> {
  return env.EMAIL_PROVIDER === "resend" ? resendEmailAdapter : consoleEmailAdapter;
}
