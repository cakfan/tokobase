import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Saat dev, teruskan /api ke Worker lokal (wrangler dev).
    proxy: { "/api": "http://localhost:8787" },
  },
});
