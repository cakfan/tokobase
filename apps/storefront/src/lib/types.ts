export type Variant = {
  id: string;
  productId: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  reserved: number;
  metadata: Record<string, unknown> | null;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: "draft" | "active" | "archived";
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  variants: Variant[];
};

export type CheckoutResponse = {
  orderId: string;
  orderNumber: string;
  status: "awaiting_payment";
  subtotal: number;
  total: number;
  shipping: { cost: number; label: string };
  expiresAt: string;
  payment: {
    id: string;
    amount: number;
    instructions: Record<string, unknown> | null;
  };
};

export type StoreInfo = { name: string; currency: string };

export type CartLine = {
  variantId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  sku: string;
  price: number;
  quantity: number;
  max: number;
};
