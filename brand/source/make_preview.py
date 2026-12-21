#!/usr/bin/env python3
"""Membuat lembar uji visual logo (docs/brand/preview.png): beragam latar dan ukuran kecil."""
import io
from pathlib import Path
import cairosvg
from PIL import Image, ImageDraw, ImageFont

BRAND = Path(__file__).resolve().parent.parent
L = BRAND / "logo"; E = BRAND / "exports"
OUT = BRAND.parent / "docs" / "brand" / "preview.png"; OUT.parent.mkdir(parents=True, exist_ok=True)

def r(name, w=None, h=None):
    return Image.open(io.BytesIO(cairosvg.svg2png(url=str(L / name), output_width=w, output_height=h))).convert("RGBA")

W, H = 1600, 1640
img = Image.new("RGB", (W, H), "#FFFFFF"); d = ImageDraw.Draw(img)
try: f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
except Exception: f = ImageFont.load_default()

def tile(x, y, w, h, bg, label="", lc="#555555"):
    d.rectangle([x, y, x + w, y + h], fill=bg)
    if label: d.text((x + 14, y + 10), label, fill=lc, font=f)

def paste(im, cx, cy):
    img.paste(im, (int(cx - im.width / 2), int(cy - im.height / 2)), im)

tw = W // 5
for i, (bg, v, lab, lc) in enumerate([
    ("#FFFFFF", "horizontal-color", "Putih", "#555555"),
    ("#F6F4EE", "horizontal-color", "Kapur", "#555555"),
    ("#0E1330", "horizontal-reverse", "Tinta", "#AAAAAA"),
    ("#4A55FF", "horizontal-white", "Kobalt (1 warna putih)", "#DDDDFF"),
    ("#FFB000", "horizontal-ink", "Kunyit (1 warna tinta)", "#333333")]):
    x = i * tw; tile(x, 0, tw, 240, bg, lab, lc); paste(r(f"tokobase-logo-{v}.svg", tw - 60), x + tw / 2, 125)

tile(0, 240, W, 300, "#FFFFFF", "Stacked / wordmark / ikon aplikasi / favicon")
paste(r("tokobase-logo-stacked-color.svg", 260), 200, 400)
tile(400, 270, 420, 270, "#0E1330"); paste(r("tokobase-logo-stacked-reverse.svg", 260), 610, 405)
paste(r("tokobase-wordmark-color.svg", 300), 1020, 350); paste(r("tokobase-wordmark-ink.svg", 300), 1020, 440)
paste(r("tokobase-app-icon.svg", 180, 180), 1280, 400); paste(r("tokobase-favicon.svg", 64, 64), 1440, 400)

y0 = 540
tile(0, y0, W // 2, 200, "#FFFFFF", "Tanda: 16 / 24 / 32 / 48 / 64 px")
tile(W // 2, y0, W // 2, 200, "#0E1330", "Tanda reverse: 16 / 24 / 32 / 48 / 64 px", "#AAAAAA")
x = 60
for s in (16, 24, 32, 48, 64):
    paste(r("tokobase-mark.svg", s), x + s / 2, y0 + 115); x += s + 70
x = W // 2 + 60
for s in (16, 24, 32, 48, 64):
    paste(r("tokobase-mark-reverse.svg", s), x + s / 2, y0 + 115); x += s + 70

y1 = 740
tile(0, y1, W // 2, 200, "#FFFFFF", "Lockup horizontal: lebar 80 / 112 / 160 / 224 px")
x = 40
for s in (80, 112, 160, 224):
    paste(r("tokobase-logo-horizontal-color.svg", s), x + s / 2, y1 + 115); x += s + 40
tile(W // 2, y1, W // 2, 200, "#F6F4EE", "Favicon asli 16 / 32 / 48 px + 16 px diperbesar 8x")
fx = W // 2 + 50
for s in (16, 32, 48):
    paste(Image.open(E / f"favicon-{s}.png").convert("RGBA"), fx + s / 2, y1 + 115); fx += s + 40
paste(Image.open(E / "favicon-16.png").convert("RGBA").resize((128, 128), Image.NEAREST), fx + 80, y1 + 115)

img.paste(Image.open(E / "readme-banner-1280x320.png").convert("RGB"), (0, 950))
img.paste(Image.open(E / "og-image-1200x630.png").convert("RGB").resize((600, 315)), (0, 1290))
d.text((630, 1300), "Kiri: OG image 1200x630 (diperkecil). Atas: README banner 1280x320.", fill="#555555", font=f)
img.save(OUT); print(OUT, img.size)
