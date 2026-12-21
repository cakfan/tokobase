import { z } from "zod";

// Skema bersama: dipakai API untuk validasi, admin dan storefront untuk form.

export const rupiahSchema = z.number().int().nonnegative();

export const checkoutItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().positive().max(999),
});

export const checkoutSchema = z.object({
  email: z.string().email(),
  phone: z.string().min(8).max(20).optional(),
  items: z.array(checkoutItemSchema).min(1),
  paymentProvider: z.string().min(1),
  paymentMethod: z.string().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
