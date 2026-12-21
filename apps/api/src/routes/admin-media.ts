import { Hono } from "hono";
import type { Env } from "../env";

export const adminMedia = new Hono<{ Bindings: Env }>();

const MAX_BYTES = 2 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

adminMedia.post("/", async (c) => {
  const form = await c.req.parseBody();
  const file = form["file"];
  if (!(file instanceof File)) return c.json({ error: "file_required" }, 400);
  if (file.size > MAX_BYTES) return c.json({ error: "file_too_large" }, 413);

  const extension = EXTENSIONS[file.type];
  if (!extension) return c.json({ error: "unsupported_type" }, 415);

  // Tidak ada pemrosesan gambar di Worker: hanya simpan bytes apa adanya.
  const key = `products/${crypto.randomUUID()}.${extension}`;
  await c.env.BUCKET.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });

  const url = new URL(`/api/media/${key}`, c.req.url).toString();
  return c.json({ key, url }, 201);
});
