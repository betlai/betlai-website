#!/usr/bin/env python3
"""
Prepare web assets from the BETLAI pitch deck.

Usage:  python3 scripts/prepare-assets.py /path/to/unzipped-pptx/ppt/media

Outputs (all committed in the repo, so this only needs re-running if the deck changes):
  public/assets/img/*.webp        optimised photos / product packs / logo / leaf cut-outs
  public/assets/icons/*.png       the deck's own icon set (used as CSS masks)
  public/assets/fonts/*.woff      Caladea (Cambria-metric) + Carlito (Calibri-metric), Latin subset
  src/image-manifest.json         name -> { w, h, widths } used by the <Img> component
"""
import json, os, shutil, sys
import numpy as np
import cv2
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

MEDIA = sys.argv[1] if len(sys.argv) > 1 else "ppt/media"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "public/assets/img")
ICO = os.path.join(ROOT, "public/assets/icons")
FNT = os.path.join(ROOT, "public/assets/fonts")
for d in (IMG, ICO, FNT):
    os.makedirs(d, exist_ok=True)

manifest = {}


def save_set(name, im, widths, q=78, lossless=False):
    """Save im as name-<w>.webp for each width <= source width."""
    W, H = im.size
    ws = sorted({w for w in widths if w < W} | {min(max(widths), W)})
    out = []
    for w in ws:
        h = round(H * w / W)
        r = im.resize((w, h), Image.LANCZOS) if w != W else im
        path = os.path.join(IMG, f"{name}-{w}.webp")
        if lossless:
            r.save(path, "WEBP", lossless=True, quality=90, method=6)
        else:
            r.save(path, "WEBP", quality=q, method=6)
        out.append(w)
    manifest[name] = {"w": W if max(ws) == W else max(ws), "h": H if max(ws) == W else round(H * max(ws) / W), "widths": out}
    # keep w/h as the largest variant so the aspect ratio is exact
    big = max(out)
    manifest[name]["w"], manifest[name]["h"] = big, round(H * big / W)


def open_(n):
    return Image.open(os.path.join(MEDIA, n))


# ------------------------------------------------------------------ photos
photos = {
    # hero / backgrounds
    "hero-leaves": ("Slide-1-image-1.jpeg", [900, 1600, 2400], 72),
    "leaves-bright": ("Slide-6-image-1.jpeg", [900, 1600, 2400], 72),
    "bg-leaf-a": ("Slide-3-image-1.jpeg", [900, 1600, 2400], 70),
    "bg-leaf-b": ("Slide-10-image-1.jpeg", [900, 1600, 2400], 70),
    "bg-leaf-c": ("Slide-14-image-1.jpeg", [900, 1600, 2400], 70),
    "bg-leaf-d": ("Slide-16-image-1.jpeg", [900, 1600, 2400], 70),
    # editorial photography
    "farm-hands": ("image-2-1.jpg", [640, 1000, 1500], 78),
    "farm-field": ("image-3-3.jpg", [640, 1000, 1600], 76),
    "farmer-seated": ("image-3-5.jpg", [640, 1000, 1600], 76),
    "leaf-closeup": ("image-4-1.jpg", [600, 1000, 1200], 78),
    "leaf-branch": ("image-4-2.jpg", [600, 760], 78),
    "farmer-picking": ("image-4-3.jpg", [640, 1000, 1057], 76),
    "leaf-floor": ("image-4-4.jpg", [640, 1057], 76),
    "leaf-shoot": ("image-5-1.jpg", [600, 1100], 78),
    # planned facility concept visuals (labelled "concept" in the UI)
    "facility": ("image-7-8.png", [700, 1400], 80),
    "processing": ("image-7-9.png", [700, 1400], 80),
    "packaging": ("image-7-10.png", [700, 1400], 80),
    # team
    "team-shanthakumar": ("image-15-1.jpg", [420, 900], 80),
    "team-devibala": ("image-15-2.jpg", [420, 900], 80),
    "team-sivasankar": ("image-15-3.jpg", [420, 900], 80),
}
for name, (src, widths, q) in photos.items():
    im = open_(src)
    im = im.convert("RGB") if im.mode != "RGBA" else im.convert("RGB")
    save_set(name, im, widths, q)

# map (RGBA PNG on sand)
m = open_("image-9-1.png").convert("RGBA")
save_set("tn-map", m, [400, 606], 85)

# ------------------------------------------------------------------ product packs (transparent cut-outs, supplied by the deck)
packs = {
    "pack-candy-jar": "image-13-1.png",
    "pack-candy-pouch": "image-13-2.png",
    "pack-brew": "image-13-3.png",
    "pack-mukwas": "image-13-4.png",
}
for name, src in packs.items():
    im = open_(src).convert("RGBA")
    save_set(name, im, [360, 620], 88)

# ------------------------------------------------------------------ logos
logo = open_("image-1-2.png").convert("RGBA")          # green wordmark, transparent
save_set("logo", logo, [360, 720, 1200], lossless=True)
pill = open_("image-8-1.png").convert("RGBA")          # wordmark on lime pill
save_set("logo-pill", pill, [360, 720, 1240], lossless=True)

# favicon / touch icon: the "B" of the wordmark on the lime brand colour
# the "B": first glyph of the transparent wordmark (cut at the first fully transparent column)
la = np.array(logo)[..., 3]
cols = (la > 20).any(axis=0)
x_start = int(np.argmax(cols))
x_end = x_start
while x_end < len(cols) and cols[x_end]:
    x_end += 1
b2 = logo.crop((x_start, 0, x_end, logo.size[1]))
b2 = b2.crop(b2.getbbox())
icon = Image.new("RGBA", (256, 256), (200, 220, 86, 255))
b2.thumbnail((150, 160), Image.LANCZOS)
icon.alpha_composite(b2, ((256 - b2.size[0]) // 2, (256 - b2.size[1]) // 2))
mask = Image.new("L", (256, 256), 0)
from PIL import ImageDraw
ImageDraw.Draw(mask).rounded_rectangle((0, 0, 255, 255), radius=56, fill=255)
icon.putalpha(mask)
icon.save(os.path.join(ROOT, "public/favicon.png"))
icon.resize((180, 180), Image.LANCZOS).save(os.path.join(ROOT, "public/apple-touch-icon.png"))
icon.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, "public/assets/img/og-mark.png"))

# ------------------------------------------------------------------ real-photo betel leaf cut-out (from the hands photo)
src = cv2.imread(os.path.join(MEDIA, "image-2-1.jpg"))
hsv = cv2.cvtColor(src, cv2.COLOR_BGR2HSV)
Hh, Ss, Vv = [hsv[..., i].astype(int) for i in range(3)]
m = ((Hh >= 32) & (Hh <= 62) & (Ss >= 110) & (Vv >= 115)).astype(np.uint8)
m[:420, :] = 0
n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
c = lab[1000, 750]
mask = (lab == c).astype(np.uint8)
mask = ndi.binary_fill_holes(mask).astype(np.uint8)
mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
# pull the edge in a touch so no hand/background fringe survives, then feather
mask = cv2.erode(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
alpha = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 2.2)
ys, xs = np.where(mask > 0)
pad = 14
x0, x1, y0, y1 = xs.min() - pad, xs.max() + pad, ys.min() - pad, ys.max() + pad
rgb = cv2.cvtColor(src, cv2.COLOR_BGR2RGB)[y0:y1, x0:x1]
a = (np.clip(alpha[y0:y1, x0:x1], 0, 1) * 255).astype(np.uint8)
leaf = Image.fromarray(np.dstack([rgb, a]), "RGBA")
save_set("leaf-cutout", leaf, [420, 760], 86)
# a mirrored copy lets us vary the leaves without a second photo
save_set("leaf-cutout-flip", leaf.transpose(Image.FLIP_LEFT_RIGHT), [420, 760], 86)

# ------------------------------------------------------------------ icons (the deck's own icon set)
icons = {
    "sprout": "image-2-2.png", "hand": "image-2-3.png", "handshake": "image-2-4.png", "arrows": "image-2-5.png",
    "leaf": "image-2-6.png", "target": "image-3-2.png", "flag": "image-3-4.png", "flask": "image-5-3.png",
    "candy": "image-5-4.png", "people": "image-5-5.png", "tractor": "image-5-6.png", "clipboard": "image-7-3.png",
    "gears": "image-7-4.png", "factory": "image-7-5.png", "box": "image-7-6.png", "truck": "image-7-7.png",
    "warehouse": "image-8-2.png", "store": "image-8-3.png", "cart": "image-8-4.png", "phone-mobile": "image-8-5.png",
    "building": "image-10-2.png", "rocket": "image-10-5.png", "layers": "image-10-7.png", "tag": "image-11-4.png",
    "gift": "image-11-5.png", "heart": "image-11-6.png", "pin": "image-12-3.png", "check": "image-12-10.png",
    "half": "image-12-11.png", "phone": "image-16-3.png", "globe": "image-16-4.png", "mail": "image-16-5.png",
}
for name, src_name in icons.items():
    shutil.copyfile(os.path.join(MEDIA, src_name), os.path.join(ICO, f"{name}.png"))

# ------------------------------------------------------------------ fonts (metric-compatible with the deck's Cambria / Calibri)
from fontTools import subset
from fontTools.ttLib import TTFont

FONT_SRC = "/usr/share/fonts/truetype/crosextra"
fonts = ["Caladea-Regular", "Caladea-Italic", "Caladea-Bold", "Caladea-BoldItalic", "Carlito-Regular", "Carlito-Italic", "Carlito-Bold"]
unicodes = list(range(0x20, 0x7F)) + list(range(0xA0, 0x180)) + [0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2192, 0x2190, 0x2248, 0x20B9, 0x2122, 0x00AE, 0x00B7, 0x2715, 0x2197]
for f in fonts:
    opts = subset.Options()
    opts.flavor = "woff"
    opts.layout_features = ["kern", "liga", "lnum", "pnum", "onum", "tnum", "case"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    font = TTFont(os.path.join(FONT_SRC, f + ".ttf"))
    s = subset.Subsetter(opts)
    s.populate(unicodes=unicodes)
    s.subset(font)
    font.flavor = "woff"
    font.save(os.path.join(FNT, f + ".woff"))

with open(os.path.join(ROOT, "src/image-manifest.json"), "w") as fh:
    json.dump(manifest, fh, indent=1, sort_keys=True)

print("images:", len(manifest), "icons:", len(icons))
tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(os.path.join(ROOT, "public")) for f in fs)
print("public/ total: %.1f MB" % (tot / 1e6))
