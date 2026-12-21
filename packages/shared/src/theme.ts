import type { Theme } from "./validation";

/** Tema awal untuk toko yang belum menjalankan editor. */
export function defaultTheme(): Theme {
  return {
    sections: [
      {
        id: "hero-default",
        type: "hero",
        settings: { align: "left" },
        blocks: [
          { id: "hero-title", type: "heading", props: { text: "Selamat datang di toko kami" } },
          { id: "hero-subtitle", type: "text", props: { text: "Produk pilihan dengan harga terjangkau." } },
          { id: "hero-cta", type: "button", props: { label: "Lihat katalog", href: "#katalog" } },
        ],
      },
      {
        id: "featured-default",
        type: "featured_products",
        settings: { limit: 4, title: "Produk pilihan" },
        blocks: [],
      },
      {
        id: "about-default",
        type: "rich_text",
        settings: {},
        blocks: [
          { id: "about-title", type: "heading", props: { text: "Tentang toko" } },
          { id: "about-text", type: "text", props: { text: "Isi dengan deskripsi toko Anda melalui editor tema." } },
        ],
      },
    ],
  };
}
