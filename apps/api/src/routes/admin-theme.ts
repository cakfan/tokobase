import { Hono } from "hono";
import { themeSchema } from "@tokobase/shared";
import type { Env } from "../env";
import { readTheme, writeTheme } from "./theme-store";

export const adminTheme = new Hono<{ Bindings: Env }>();

adminTheme.get("/", async (c) => c.json({ theme: await readTheme(c.env) }));

adminTheme.put("/", async (c) => {
  const parsed = themeSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "invalid_input", details: parsed.error.flatten() }, 400);
  await writeTheme(c.env, parsed.data);
  return c.json({ theme: parsed.data });
});
