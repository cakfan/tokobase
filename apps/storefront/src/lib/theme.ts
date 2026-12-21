import { defaultTheme, type Theme } from "@tokobase/shared";
import { API_URL } from "./api";

export async function getTheme(): Promise<Theme> {
  try {
    const response = await fetch(`${API_URL}/api/v1/setup/theme`);
    if (!response.ok) throw new Error(`API ${response.status}`);
    const payload = (await response.json()) as { theme: Theme };
    return payload.theme;
  } catch {
    return defaultTheme();
  }
}
