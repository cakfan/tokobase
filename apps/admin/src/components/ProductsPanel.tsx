import { useEffect, useState, type FormEvent } from "react";
import { formatRupiah } from "@tokobase/shared";
import { apiFetch, mediaUrl, type Product, type Variant } from "../api";

function pesan(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function imageKeys(metadata: Record<string, unknown> | null): string[] {
  const raw = metadata?.images;
  return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string") : [];
}

export function ProductsPanel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Product["status"]>("draft");
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const data = await apiFetch<{ products: Product[] }>("/api/v1/admin/products");
      setProducts(data.products);
    } catch (err) {
      setError(pesan(err, "Gagal memuat produk."));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function resetForm() {
    setEditingId(null);
    setSlug("");
    setName("");
    setDescription("");
    setStatus("draft");
    setImages([]);
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setSlug(product.slug);
    setName(product.name);
    setDescription(product.description ?? "");
    setStatus(product.status);
    setImages(imageKeys(product.metadata));
    setShowForm(true);
    setError("");
    setNotice("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const body = JSON.stringify({
        slug,
        name,
        description: description || undefined,
        status,
        metadata: { images },
      });
      if (editingId) {
        await apiFetch(`/api/v1/admin/products/${editingId}`, { method: "PATCH", body });
        setNotice("Produk diperbarui.");
      } else {
        await apiFetch("/api/v1/admin/products", { method: "POST", body });
        setNotice("Produk dibuat.");
      }
      resetForm();
      setShowForm(false);
      await load();
    } catch (err) {
      setError(pesan(err, "Gagal menyimpan produk."));
    }
  }

  async function remove(product: Product) {
    if (!window.confirm(`Hapus produk "${product.name}" beserta semua variannya?`)) return;
    setError("");
    try {
      await apiFetch(`/api/v1/admin/products/${product.id}`, { method: "DELETE" });
      setNotice("Produk dihapus.");
      if (expanded === product.id) setExpanded(null);
      if (editingId === product.id) resetForm();
      await load();
    } catch (err) {
      setError(pesan(err, "Gagal menghapus produk."));
    }
  }

  async function upload(event: FormEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setError("");
    try {
      const data = new FormData();
      data.append("file", file);
      const result = await apiFetch<{ key: string }>("/api/v1/admin/media", { method: "POST", body: data });
      setImages((current) => [...current, result.key]);
      setNotice("Gambar diunggah. Simpan produk untuk menyimpan tautannya.");
    } catch (err) {
      setError(pesan(err, "Gagal mengunggah gambar."));
    } finally {
      event.currentTarget.value = "";
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Produk</h2>
          <p className="muted">Kelola katalog dan varian. Harga dalam rupiah bulat.</p>
        </div>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            resetForm();
            setShowForm((current) => !current);
          }}
        >
          {showForm ? "Tutup form" : "Tambah produk"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      {showForm && (
        <form className="form" onSubmit={save}>
          <label>
            Slug
            <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="kaos-polos-hitam" required />
          </label>
          <label>
            Nama
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Deskripsi
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </label>
          <label>
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value as Product["status"])}>
              <option value="draft">draft</option>
              <option value="active">active</option>
              <option value="archived">archived</option>
            </select>
          </label>
          <div className="form">
            <span className="muted">Gambar (maks. 2 MB, JPG/PNG/WebP/AVIF)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => void upload(e)} />
            {images.length > 0 && (
              <div className="thumbs">
                {images.map((key) => (
                  <span key={key} className="thumb">
                    <img src={mediaUrl(key)} alt="Pratinjau produk" />
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => setImages((current) => current.filter((item) => item !== key))}
                    >
                      Hapus
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <button type="submit">{editingId ? "Simpan perubahan" : "Buat produk"}</button>
        </form>
      )}

      <div className="product-list">
        {products.map((product) => (
          <article key={product.id} className="product-item">
            <div className="product-head">
              <div>
                <strong>{product.name}</strong> <span className="muted">/{product.slug}</span>
                <p className="muted">{product.variants?.length ?? 0} varian · {product.status}</p>
              </div>
              <div className="row-actions">
                <button type="button" className="ghost" onClick={() => startEdit(product)}>Ubah</button>
                <button type="button" className="ghost" onClick={() => setExpanded(expanded === product.id ? null : product.id)}>
                  Varian
                </button>
                <button type="button" className="ghost danger-text" onClick={() => void remove(product)}>Hapus</button>
              </div>
            </div>
            {imageKeys(product.metadata).length > 0 && (
              <div className="thumbs">
                {imageKeys(product.metadata).map((key) => (
                  <img key={key} src={mediaUrl(key)} alt={product.name} />
                ))}
              </div>
            )}
            {expanded === product.id && <Variants product={product} onChange={() => void load()} onMessage={setNotice} />}
          </article>
        ))}
        {products.length === 0 && <p className="muted">Belum ada produk.</p>}
      </div>
    </section>
  );
}

function Variants({ product, onChange, onMessage }: { product: Product; onChange: () => void; onMessage: (value: string) => void }) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [error, setError] = useState("");

  async function add(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await apiFetch(`/api/v1/admin/products/${product.id}/variants`, {
        method: "POST",
        body: JSON.stringify({ sku, name, price: Number(price), stock: Number(stock) }),
      });
      setSku("");
      setName("");
      setPrice("");
      setStock("0");
      onMessage("Varian ditambahkan.");
      onChange();
    } catch (err) {
      setError(pesan(err, "Gagal menambah varian."));
    }
  }

  return (
    <div className="variants">
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr><th>SKU</th><th>Nama</th><th>Harga</th><th>Stok</th><th>Ditahan</th><th /></tr>
        </thead>
        <tbody>
          {(product.variants ?? []).map((variant) => (
            <VariantRow key={variant.id} variant={variant} onChange={onChange} onMessage={onMessage} />
          ))}
        </tbody>
      </table>
      <form className="inline-form" onSubmit={add}>
        <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU" required />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama varian" required />
        <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Harga (rupiah)" inputMode="numeric" required />
        <input value={stock} onChange={(e) => setStock(e.target.value)} placeholder="Stok" inputMode="numeric" required />
        <button type="submit">Tambah varian</button>
      </form>
    </div>
  );
}

function VariantRow({ variant, onChange, onMessage }: { variant: Variant; onChange: () => void; onMessage: (value: string) => void }) {
  const [price, setPrice] = useState(String(variant.price));
  const [stock, setStock] = useState(String(variant.stock));
  const [error, setError] = useState("");

  async function save() {
    setError("");
    try {
      await apiFetch(`/api/v1/admin/products/variants/${variant.id}`, {
        method: "PATCH",
        body: JSON.stringify({ price: Number(price), stock: Number(stock) }),
      });
      onMessage("Varian diperbarui.");
      onChange();
    } catch (err) {
      setError(pesan(err, "Gagal menyimpan varian."));
    }
  }

  async function remove() {
    if (!window.confirm(`Hapus varian ${variant.sku}?`)) return;
    try {
      await apiFetch(`/api/v1/admin/products/variants/${variant.id}`, { method: "DELETE" });
      onMessage("Varian dihapus.");
      onChange();
    } catch (err) {
      setError(pesan(err, "Gagal menghapus varian."));
    }
  }

  return (
    <tr>
      <td>{variant.sku}</td>
      <td>{variant.name}</td>
      <td><input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="numeric" aria-label={`Harga ${variant.sku}`} /></td>
      <td><input value={stock} onChange={(e) => setStock(e.target.value)} inputMode="numeric" aria-label={`Stok ${variant.sku}`} /></td>
      <td>{variant.reserved}</td>
      <td>
        <div className="row-actions">
          <button type="button" className="ghost" onClick={() => void save()}>Simpan</button>
          <button type="button" className="ghost danger-text" onClick={() => void remove()}>Hapus</button>
        </div>
        {error && <p className="error">{error}</p>}
        <span className="muted">{formatRupiah(variant.price)}</span>
      </td>
    </tr>
  );
}
