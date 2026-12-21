import { useEffect, useState } from "react";
import type { Theme, ThemeBlock, ThemeBlockType, ThemeSection, ThemeSectionType } from "@tokobase/shared";
import { apiFetch, STOREFRONT_URL } from "../api";

const SECTION_TYPES: ThemeSectionType[] = ["hero", "featured_products", "rich_text", "cta"];
const BLOCK_TYPES: ThemeBlockType[] = ["heading", "text", "button"];

function pesan(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function prop(block: ThemeBlock, key: string): string {
  const value = block.props[key];
  return typeof value === "string" ? value : "";
}

function newBlock(type: ThemeBlockType): ThemeBlock {
  return {
    id: crypto.randomUUID(),
    type,
    props: type === "button" ? { label: "Tombol", href: "#" } : { text: "Teks baru" },
  };
}

function newSection(type: ThemeSectionType): ThemeSection {
  const blocks =
    type === "featured_products"
      ? []
      : [newBlock("heading"), newBlock("text"), ...(type === "cta" || type === "hero" ? [newBlock("button")] : [])];
  return { id: crypto.randomUUID(), type, settings: type === "featured_products" ? { limit: 4, title: "Produk pilihan" } : {}, blocks };
}

export function ThemeEditor() {
  const [theme, setTheme] = useState<Theme>({ sections: [] });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [newType, setNewType] = useState<ThemeSectionType>("rich_text");

  async function load() {
    try {
      const data = await apiFetch<{ theme: Theme }>("/api/v1/admin/theme");
      setTheme(data.theme);
    } catch (err) {
      setError(pesan(err, "Gagal memuat tema."));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function updateSection(id: string, patch: Partial<ThemeSection>) {
    setTheme((current) => ({
      sections: current.sections.map((section) => (section.id === id ? { ...section, ...patch } : section)),
    }));
  }

  function updateSetting(id: string, key: string, value: unknown) {
    const section = theme.sections.find((item) => item.id === id);
    if (!section) return;
    updateSection(id, { settings: { ...section.settings, [key]: value } });
  }

  function updateBlock(sectionId: string, blockId: string, patch: Record<string, unknown>) {
    setTheme((current) => ({
      sections: current.sections.map((section) =>
        section.id !== sectionId
          ? section
          : {
              ...section,
              blocks: section.blocks.map((block) =>
                block.id === blockId ? { ...block, props: { ...block.props, ...patch } } : block,
              ),
            },
      ),
    }));
  }

  function removeBlock(sectionId: string, blockId: string) {
    const section = theme.sections.find((item) => item.id === sectionId);
    if (!section) return;
    updateSection(sectionId, { blocks: section.blocks.filter((block) => block.id !== blockId) });
  }

  function addBlock(sectionId: string, type: ThemeBlockType) {
    const section = theme.sections.find((item) => item.id === sectionId);
    if (!section) return;
    updateSection(sectionId, { blocks: [...section.blocks, newBlock(type)] });
  }

  function move(index: number, direction: -1 | 1) {
    const next = [...theme.sections];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    setTheme({ sections: next });
  }

  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch("/api/v1/admin/theme", { method: "PUT", body: JSON.stringify(theme) });
      setNotice("Tema tersimpan.");
    } catch (err) {
      setError(pesan(err, "Gagal menyimpan tema."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Tema & layout</h2>
          <p className="muted">Atur urutan section dan blok konten halaman beranda.</p>
        </div>
        <a className="button" href={STOREFRONT_URL} target="_blank" rel="noopener noreferrer">Lihat toko</a>
      </div>

      {error && <p className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      <div className="inline-form">
        <select value={newType} onChange={(e) => setNewType(e.target.value as ThemeSectionType)} aria-label="Jenis section baru">
          {SECTION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
        </select>
        <button type="button" className="secondary" onClick={() => setTheme((current) => ({ sections: [...current.sections, newSection(newType)] }))}>
          Tambah section
        </button>
      </div>

      <div className="theme-editor-list">
        {theme.sections.map((section, index) => (
          <article key={section.id} className="theme-section-card">
            <div className="panel-header">
              <strong>{index + 1}. {section.type}</strong>
              <div className="row-actions">
                <button type="button" className="ghost" onClick={() => move(index, -1)} disabled={index === 0}>↑</button>
                <button type="button" className="ghost" onClick={() => move(index, 1)} disabled={index === theme.sections.length - 1}>↓</button>
                <button type="button" className="ghost danger-text" onClick={() => setTheme((current) => ({ sections: current.sections.filter((item) => item.id !== section.id) }))}>
                  Hapus
                </button>
              </div>
            </div>

            {section.type === "featured_products" && (
              <div className="inline-form">
                <label>Judul
                  <input value={typeof section.settings.title === "string" ? section.settings.title : ""} onChange={(e) => updateSetting(section.id, "title", e.target.value)} />
                </label>
                <label>Jumlah produk
                  <input type="number" min="1" max="50" value={typeof section.settings.limit === "number" ? section.settings.limit : 4} onChange={(e) => updateSetting(section.id, "limit", Number(e.target.value))} />
                </label>
              </div>
            )}

            {(section.type === "hero" || section.type === "cta") && (
              <div className="inline-form">
                <label>Gambar (kunci media, opsional)
                  <input value={typeof section.settings.imageKey === "string" ? section.settings.imageKey : ""} onChange={(e) => updateSetting(section.id, "imageKey", e.target.value)} placeholder="products/....png" />
                </label>
                <label>Perataan
                  <select value={typeof section.settings.align === "string" ? section.settings.align : "left"} onChange={(e) => updateSetting(section.id, "align", e.target.value)}>
                    <option value="left">kiri</option>
                    <option value="center">tengah</option>
                  </select>
                </label>
              </div>
            )}

            <div className="theme-blocks">
              {section.blocks.map((block) => (
                <div key={block.id} className="theme-block">
                  <span className="muted">{block.type}</span>
                  {(block.type === "heading" || block.type === "text") && (
                    <input value={prop(block, "text")} onChange={(e) => updateBlock(section.id, block.id, { text: e.target.value })} aria-label={`Teks ${block.type}`} />
                  )}
                  {block.type === "button" && (
                    <>
                      <input value={prop(block, "label")} onChange={(e) => updateBlock(section.id, block.id, { label: e.target.value })} aria-label="Label tombol" />
                      <input value={prop(block, "href")} onChange={(e) => updateBlock(section.id, block.id, { href: e.target.value })} aria-label="Tautan tombol" />
                    </>
                  )}
                  <button type="button" className="ghost danger-text" onClick={() => removeBlock(section.id, block.id)}>Hapus blok</button>
                </div>
              ))}
              <div className="row-actions">
                {BLOCK_TYPES.map((type) => (
                  <button key={type} type="button" className="ghost" onClick={() => addBlock(section.id, type)}>+ {type}</button>
                ))}
              </div>
            </div>
          </article>
        ))}
        {theme.sections.length === 0 && <p className="muted">Belum ada section. Tambahkan section pertama.</p>}
      </div>

      <p><button type="submit" className="primary" onClick={() => void save()} disabled={busy}>{busy ? "Menyimpan…" : "Simpan tema"}</button></p>
    </section>
  );
}
