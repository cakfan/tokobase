#!/usr/bin/env python3
"""Menghasilkan seluruh aset logo Tokobase (SVG + PNG + ICO) dari satu sumber geometri.

Wordmark diubah menjadi path (tanpa ketergantungan font saat dipakai).
Font: Plus Jakarta Sans (SIL OFL 1.1), lihat fonts/OFL-PlusJakartaSans.txt.

Kebutuhan: pip install fonttools cairosvg pillow brotli
Jalankan : python3 brand/source/generate_assets.py
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import cairosvg
from PIL import Image
import io

HERE = Path(__file__).resolve().parent
LOGO = HERE.parent / "logo"
EXPORTS = HERE.parent / "exports"
LOGO.mkdir(exist_ok=True); EXPORTS.mkdir(exist_ok=True)

# ---- Palet ----------------------------------------------------------------
INK = "#0E1330"        # Tinta
KOBALT = "#4A55FF"     # Kobalt (primer)
KOBALT_MUDA = "#9AA1FF"  # Kobalt muda (kata "base" di latar gelap)
KUNYIT = "#FFB000"     # Kunyit (aksen)
KUNYIT_TUA = "#F29A00" # Kunyit tua (aksen di latar terang)
KAPUR = "#F6F4EE"      # Kapur (putih hangat)
WHITE = "#FFFFFF"

# ---- Geometri tanda (kanvas 64x64, isi tepat di x5..59, y6..58) ---------------
def fmt(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return s if s != "-0" else "0"

def _canopy():
    # Kanopi bergelombang tiga (api, admin, storefront) dengan dua garis panel di bagian atas.
    return ("M9 6H22.2V14H23.8V6H40.2V14H41.8V6H55A4 4 0 0 1 59 10V18"
            "A9 9 0 0 1 41 18A9 9 0 0 1 23 18A9 9 0 0 1 5 18V10A4 4 0 0 1 9 6Z")

CANOPY = _canopy()
def _rr(x, y, w, h, r):
    return (f"M{x+r} {y}H{x+w-r}A{r} {r} 0 0 1 {x+w} {y+r}V{y+h-r}A{r} {r} 0 0 1 {x+w-r} {y+h}"
            f"H{x+r}A{r} {r} 0 0 1 {x} {y+h-r}V{y+r}A{r} {r} 0 0 1 {x+r} {y}Z")

# Dua tiang kios di bawah lengkung terluar (pusat x=14 dan x=50).
POSTS = _rr(10, 22, 8, 26, 2) + _rr(46, 22, 8, 26, 2)
# Bar fondasi (base): lantai tempat kios berdiri, terpisah celah dari tiang.
BASE = _rr(6, 52, 52, 6, 3)
MARK_BOX = (5, 6, 54, 52)  # x, y, w, h

def mark_inner(main, bar):
    return f'<path d="{CANOPY}" fill="{main}"/><path d="{POSTS}" fill="{main}"/><path d="{BASE}" fill="{bar}"/>'

# ---- Teks -> path ------------------------------------------------------------
def load_font(weight):
    return TTFont(HERE / "fonts" / f"plus-jakarta-sans-latin-{weight}-normal.woff")

def text_paths(text, font, size, tracking=0.0):
    """Mengembalikan (daftar (char, d), lebar, ymin, ymax) dengan baseline di y=0 dan x mulai 0."""
    gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font["head"].unitsPerEm
    s = size / upm; x = 0.0; out = []; ymin = 1e9; ymax = -1e9
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs, ntos=fmt)
        tp = TransformPen(pen, (s, 0, 0, -s, x, 0))
        gs[g].draw(tp)
        bp = BoundsPen(gs); gs[g].draw(bp)
        if bp.bounds:
            ymin = min(ymin, -bp.bounds[3] * s); ymax = max(ymax, -bp.bounds[1] * s)
        out.append((ch, pen.getCommands()))
        x += font["hmtx"][g][0] * s + tracking * size
    return out, x - tracking * size, ymin, ymax

def word(text_split, font, size, colors, tracking, ox, oy):
    """text_split: [(teks, warna_key)] -> markup <g> dan lebar."""
    parts = []; cur = ox; total_min = 1e9; total_max = -1e9
    for t, ck in text_split:
        paths, w, ymin, ymax = text_paths(t, font, size, tracking)
        d = " ".join(p for _, p in paths)
        parts.append((d, colors[ck], cur))
        total_min = min(total_min, ymin); total_max = max(total_max, ymax)
        cur += w + tracking * size
    return parts, cur - ox - tracking * size, total_min, total_max

def render_word(parts, oy):
    return "".join(f'<path transform="translate({fmt(x)} {fmt(oy)})" d="{d}" fill="{c}"/>' for d, c, x in parts)

F800 = load_font(800); F700 = load_font(700)
TRACK = -0.012

def svg(w, h, inner, title, bg=None):
    bgr = f'<rect width="{fmt(w)}" height="{fmt(h)}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(w)} {fmt(h)}" width="{fmt(w)}" height="{fmt(h)}" role="img" aria-label="{title}">'
            f'<title>{title}</title>{bgr}{inner}</svg>\n')

def mark_svg(main, bar, bg=None, pad=0):
    x, y, w, h = MARK_BOX
    inner = f'<g transform="translate({fmt(pad - x)} {fmt(pad - y)})">{mark_inner(main, bar)}</g>'
    return svg(w + 2 * pad, h + 2 * pad, inner, "Tokobase", bg)

# Skema warna: (tanda utama, bar, 'toko', 'base')
SCHEMES = {
    "color":   dict(main=KOBALT, bar=KUNYIT_TUA, toko=INK, base=KOBALT),
    "reverse": dict(main=WHITE,  bar=KUNYIT,     toko=WHITE, base=KOBALT_MUDA),
    "ink":     dict(main=INK,    bar=INK,        toko=INK, base=INK),
    "white":   dict(main=WHITE,  bar=WHITE,      toko=WHITE, base=WHITE),
}

FS = 46
def lockup_horizontal(sc, pad=2):
    c = SCHEMES[sc]; mx, my, mw, mh = MARK_BOX
    parts, tw, ymin, ymax = word([("toko", "toko"), ("base", "base")], F800, FS, {"toko": c["toko"], "base": c["base"]}, TRACK, 0, 0)
    gap = 14
    text_h = ymax - ymin
    # tengahkan teks secara vertikal terhadap tanda
    baseline = mh / 2 + (text_h / 2) + ymin * -1 - text_h  # dihitung ulang di bawah
    baseline = (mh - text_h) / 2 - ymin
    parts, tw, _, _ = word([("toko", "toko"), ("base", "base")], F800, FS, {"toko": c["toko"], "base": c["base"]}, TRACK, mw + gap, 0)
    inner = (f'<g transform="translate({pad - mx} {pad - my})">{mark_inner(c["main"], c["bar"])}</g>'
             f'<g transform="translate({pad} {fmt(pad + baseline)})">{render_word(parts, 0)}</g>')
    return svg(mw + gap + tw + 2 * pad, mh + 2 * pad, inner, "Tokobase")

def lockup_stacked(sc, pad=2):
    c = SCHEMES[sc]; mx, my, mw, mh = MARK_BOX
    scale = 1.5; gap = 16
    parts, tw, ymin, ymax = word([("toko", "toko"), ("base", "base")], F800, FS, {"toko": c["toko"], "base": c["base"]}, TRACK, 0, 0)
    W = max(tw, mw * scale); text_h = ymax - ymin
    H = mh * scale + gap + text_h
    inner = (f'<g transform="translate({fmt(pad + (W - mw * scale) / 2)} {pad}) scale({scale}) translate({-mx} {-my})">{mark_inner(c["main"], c["bar"])}</g>'
             f'<g transform="translate({fmt(pad + (W - tw) / 2)} {fmt(pad + mh * scale + gap - ymin)})">{render_word(parts, 0)}</g>')
    return svg(W + 2 * pad, H + 2 * pad, inner, "Tokobase")

def wordmark(sc, pad=2):
    c = SCHEMES[sc]
    parts, tw, ymin, ymax = word([("toko", "toko"), ("base", "base")], F800, FS, {"toko": c["toko"], "base": c["base"]}, TRACK, 0, 0)
    return svg(tw + 2 * pad, ymax - ymin + 2 * pad, f'<g transform="translate({pad} {fmt(pad - ymin)})">{render_word(parts, 0)}</g>', "Tokobase")

def app_icon(size=512, rx_ratio=0.22, full_bleed=False, scale=0.62):
    # Ubin kobalt dengan tanda putih + bar kunyit. full_bleed=True untuk maskable (tanpa sudut membulat).
    mx, my, mw, mh = MARK_BOX
    s = size * scale / mw
    tx = (size - mw * s) / 2 - mx * s; ty = (size - mh * s) / 2 - my * s
    rx = 0 if full_bleed else size * rx_ratio
    inner = (f'<rect width="{size}" height="{size}" rx="{fmt(rx)}" fill="{KOBALT}"/>'
             f'<g transform="translate({fmt(tx)} {fmt(ty)}) scale({fmt(s)})">{mark_inner(WHITE, KUNYIT)}</g>')
    return svg(size, size, inner, "Tokobase")

def scallop_row(width, r, color, y=0, offset=0):
    n = int(width // (2 * r)) + 2
    d = f"M{-2*r} {y}H{fmt(width + 2*r)}"
    d = f"M{fmt(-2*r + offset)} {y}"
    for i in range(n + 1):
        d += f"h{fmt(2*r)}"
    # lebih sederhana: bangun sebagai gabungan setengah lingkaran
    parts = ""
    x = -2 * r + offset
    while x < width + 2 * r:
        parts += f'<path d="M{fmt(x)} {y}a{r} {r} 0 0 0 {fmt(2*r)} 0z" fill="{color}"/>'
        x += 2 * r
    return parts

def og_image():
    W, H = 1200, 630
    c = SCHEMES["reverse"]
    # kanopi di tepi atas
    awning = f'<rect width="{W}" height="64" fill="{KOBALT}"/>' + scallop_row(W, 40, KOBALT, 64)
    # lockup horizontal besar
    sc = 3.2; mx, my, mw, mh = MARK_BOX
    parts, tw, ymin, ymax = word([("toko", "toko"), ("base", "base")], F800, FS * sc, {"toko": WHITE, "base": KOBALT_MUDA}, TRACK, 0, 0)
    text_h = ymax - ymin; mark_h = mh * sc
    x0 = 90; y0 = 190
    baseline = (mark_h - text_h) / 2 - ymin
    tag_parts, tagw, tymin, tymax = word([("Fondasi toko online open source.", "t")], F700, 40, {"t": "#C9CDF5"}, 0, 0, 0)
    inner = (awning +
             f'<g transform="translate({x0} {y0}) scale({sc}) translate({-mx} {-my})">{mark_inner(WHITE, KUNYIT)}</g>'
             f'<g transform="translate({fmt(x0 + mw*sc + 40)} {fmt(y0 + baseline)})">{render_word(parts, 0)}</g>'
             f'<g transform="translate({x0} {fmt(y0 + mark_h + 90)})">{render_word(tag_parts, 0)}</g>'
             f'<g transform="translate({x0} {H - 70})">{render_word(word([("Berjalan di Cloudflare free tier. Bebas Anda kembangkan.", "t")], F700, 28, {"t": "#8D93C9"}, 0, 0, 0)[0], 0)}</g>')
    return svg(W, H, inner, "Tokobase - Fondasi toko online open source", INK)

def readme_banner():
    W, H = 1280, 320
    sc = 2.3; mx, my, mw, mh = MARK_BOX
    parts, tw, ymin, ymax = word([("toko", "toko"), ("base", "base")], F800, FS * sc, {"toko": INK, "base": KOBALT}, TRACK, 0, 0)
    text_h = ymax - ymin; mark_h = mh * sc
    x0 = 72; y0 = (H - mark_h) / 2 + 8
    baseline = (mark_h - text_h) / 2 - ymin
    tag_parts, _, _, _ = word([("Fondasi toko online open source untuk UMKM.", "t")], F700, 26, {"t": "#59608A"}, 0, 0, 0)
    inner = (f'<rect width="{W}" height="14" fill="{KOBALT}"/>' + scallop_row(W, 14, KOBALT, 14) +
             f'<g transform="translate({x0} {fmt(y0)}) scale({sc}) translate({-mx} {-my})">{mark_inner(KOBALT, KUNYIT_TUA)}</g>'
             f'<g transform="translate({fmt(x0 + mw*sc + 30)} {fmt(y0 + baseline)})">{render_word(parts, 0)}</g>'
             f'<g transform="translate({fmt(x0 + mw*sc + 34)} {fmt(y0 + mark_h + 38)})">{render_word(tag_parts, 0)}</g>')
    return svg(W, H, inner, "Tokobase", KAPUR)

def write(path, content):
    (LOGO / path).write_text(content, encoding="utf-8")

def png(svg_text, name, w=None, h=None, bg=None):
    data = cairosvg.svg2png(bytestring=svg_text.encode(), output_width=w, output_height=h, background_color=bg)
    (EXPORTS / name).write_bytes(data)
    return data

def main():
    # Tanda
    write("tokobase-mark.svg", mark_svg(KOBALT, KUNYIT_TUA, pad=2))
    write("tokobase-mark-reverse.svg", mark_svg(WHITE, KUNYIT, pad=2))
    write("tokobase-mark-ink.svg", mark_svg(INK, INK, pad=2))
    write("tokobase-mark-white.svg", mark_svg(WHITE, WHITE, pad=2))
    # Lockup
    for sc in SCHEMES:
        write(f"tokobase-logo-horizontal-{sc}.svg", lockup_horizontal(sc))
        write(f"tokobase-logo-stacked-{sc}.svg", lockup_stacked(sc))
        write(f"tokobase-wordmark-{sc}.svg", wordmark(sc))
    # Ikon aplikasi / favicon
    write("tokobase-app-icon.svg", app_icon(512, scale=0.66))
    write("tokobase-favicon.svg", app_icon(64, scale=0.7))
    write("tokobase-app-icon-maskable.svg", app_icon(512, full_bleed=True, scale=0.5))
    write("tokobase-og-image.svg", og_image())
    write("tokobase-readme-banner.svg", readme_banner())

    # Ekspor PNG / ICO
    icon = app_icon(512, scale=0.66)
    png(icon, "app-icon-512.png", 512, 512)
    png(icon, "app-icon-192.png", 192, 192)
    png(icon, "apple-touch-icon-180.png", 180, 180)
    png(icon, "github-avatar-500.png", 500, 500)
    png(app_icon(512, full_bleed=True, scale=0.5), "app-icon-maskable-512.png", 512, 512)
    for s in (16, 32, 48):
        png(app_icon(64, scale=0.7), f"favicon-{s}.png", s, s)
    imgs = [Image.open(io.BytesIO(cairosvg.svg2png(bytestring=app_icon(64, scale=0.7).encode(), output_width=s, output_height=s))) for s in (16, 32, 48)]
    imgs[-1].save(EXPORTS / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=imgs[:-1])
    png(og_image(), "og-image-1200x630.png", 1200, 630)
    png(readme_banner(), "readme-banner-1280x320.png", 1280, 320)
    png(lockup_horizontal("color"), "logo-horizontal-color-1200w.png", 1200, None)
    png(lockup_horizontal("reverse"), "logo-horizontal-reverse-1200w.png", 1200, None)
    png(lockup_stacked("color"), "logo-stacked-color-800w.png", 800, None)
    png(mark_svg(KOBALT, KUNYIT_TUA, pad=2), "mark-color-512.png", 512, None)

if __name__ == "__main__":
    main()
    print("Aset logo dibuat di", LOGO, "dan", EXPORTS)
