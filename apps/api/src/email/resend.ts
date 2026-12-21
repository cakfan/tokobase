import type { EmailAdapter } from "@tokobase/core/notifications";
import type { Env } from "../env";

export const resendEmailAdapter: EmailAdapter<Env> = {
  id: "resend",

  async send(message, env) {
    const apiKey = env.RESEND_API_KEY;
    const from = env.EMAIL_FROM;
    if (!apiKey || !from) throw new Error("RESEND_API_KEY / EMAIL_FROM belum diisi.");

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        ...(message.html ? { html: message.html } : {}),
      }),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      throw new Error(`Resend ${response.status}: ${detail}`);
    }
  },
};
