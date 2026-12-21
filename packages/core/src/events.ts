/** Event domain untuk plugin. Plugin tidak mengubah status; mereka hanya bereaksi. */

export type DomainEvent =
  | { type: "order.created"; orderId: string; orderNumber: string; total: number; customerEmail: string }
  | { type: "order.paid"; orderId: string; amount: number }
  | { type: "order.status_changed"; orderId: string; from: string; to: string; actor: string }
  | { type: "order.expired"; orderId: string }
  | { type: "product.created"; productId: string; slug: string }
  | { type: "product.updated"; productId: string; slug: string }
  | { type: "product.deleted"; productId: string; slug: string }
  | { type: "payment.gateway.changed"; gatewayIds: string[] };

export interface Plugin<Env> {
  readonly name: string;
  handle(event: DomainEvent, env: Env): Promise<void> | void;
}

/**
 * Jalankan semua plugin. Satu plugin gagal tidak menghentikan yang lain dan tidak
 * menggagalkan operasi bisnis yang memicu event.
 */
export async function emitEvents<Env>(
  env: Env,
  event: DomainEvent,
  plugins: readonly Plugin<Env>[],
): Promise<void> {
  for (const plugin of plugins) {
    try {
      await plugin.handle(event, env);
    } catch (error) {
      console.error(`[plugin:${plugin.name}] failed for ${event.type}`, error);
    }
  }
}
