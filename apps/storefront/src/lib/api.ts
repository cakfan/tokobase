import type { Product } from "./types";

export const API_URL = (import.meta.env.PUBLIC_API_URL ?? "http://localhost:8787").replace(/\/$/, "");

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) throw new Error(`API ${response.status}: ${path}`);
  return (await response.json()) as T;
}

export function mediaUrl(key: string): string {
  return `${API_URL}/api/media/${encodeURIComponent(key).replace(/%2F/gi, "/")}`;
}

export function imageKeys(product: Product): string[] {
  const raw = product.metadata?.images;
  return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string") : [];
}

export function lowestPrice(product: Product): number {
  return product.variants.length
    ? Math.min(...product.variants.map((variant) => variant.price))
    : 0;
}
