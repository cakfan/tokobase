import { defineConfig } from "drizzle-kit";

// Migrasi dihasilkan ke ./migrations lalu diterapkan oleh `wrangler d1 migrations apply`.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/schema.ts",
  out: "./migrations",
});
