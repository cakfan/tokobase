import { Hono } from "hono";
import type { Env } from "../env";

export const media = new Hono<{ Bindings: Env }>();

const KEY_PATTERN = /^products\/[0-9a-f-]+\.(?:jpg|jpeg|png|webp|avif)$/;

// Melayani gambar publik. Kunci dibatasi supaya tidak bisa membaca objek R2 sembarangan.
media.get("/*", async (c) => {
  // `c.req.param("*")` tidak terisi untuk route yang di-mount dengan `app.route`,
  // jadi ambil kunci dari path penuh dan normalkan slash depan.
  const marker = "/api/media/";
  const index = c.req.path.indexOf(marker);
  const key = (index >= 0 ? c.req.path.slice(index + marker.length) : c.req.path).replace(/^\/+/, "");
  if (!KEY_PATTERN.test(key)) return c.json({ error: "invalid_key" }, 400);

  const object = await c.env.BUCKET.get(key);
  if (!object) return c.json({ error: "not_found" }, 404);

  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
});
