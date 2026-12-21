import { API_URL } from "./api";
import type { StoreInfo } from "./types";

/** Nama toko diambil dari pengaturan hasil setup wizard. */
export async function getStore(): Promise<StoreInfo> {
  try {
    const response = await fetch(`${API_URL}/api/v1/setup/store`);
    if (!response.ok) throw new Error(`API ${response.status}`);
    const payload = (await response.json()) as { store: StoreInfo };
    return payload.store;
  } catch {
    return { name: "Toko Anda", currency: "IDR" };
  }
}
