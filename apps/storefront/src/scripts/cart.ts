import type { CartLine } from "../lib/types";

const KEY = "tokobase_cart";

export function readCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartLine =>
        typeof item === "object" &&
        item !== null &&
        typeof item.variantId === "string" &&
        typeof item.quantity === "number" &&
        item.quantity > 0,
    );
  } catch {
    return [];
  }
}

export function writeCart(lines: CartLine[]): void {
  localStorage.setItem(KEY, JSON.stringify(lines));
  document.dispatchEvent(new Event("cart:changed"));
}

export function addToCart(line: CartLine): void {
  const lines = readCart();
  const existing = lines.find((item) => item.variantId === line.variantId);
  if (existing) {
    existing.quantity = Math.min(existing.quantity + line.quantity, existing.max);
  } else {
    lines.push(line);
  }
  writeCart(lines);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

export function clearCart(): void {
  writeCart([]);
}
