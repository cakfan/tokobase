/** Kontrak pengirim email. Implementasinya ada di apps/api, bukan di core. */

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailAdapter<Env> {
  readonly id: string;
  send(message: EmailMessage, env: Env): Promise<void>;
}
