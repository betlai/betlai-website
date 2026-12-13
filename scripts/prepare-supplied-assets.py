#!/usr/bin/env python3
"""
Optimises the photographs and cut-outs supplied by BETLAI (second asset pass) and registers them in
src/image-manifest.json.

usage:  python3 scripts/prepare-supplied-assets.py <folder containing the supplied files, original names>

  Betel Brew packs     F52B6C1A…PNG (Raw) · A8F8DB1A…PNG (Clove) · F98EE858…PNG (Cinnamon) · B4C19938…PNG (Assorted)
  Leaf sheets          80C9BCAA…PNG · DD9FB9DD…PNG · 1C95B595…PNG   → individual leaf cut-outs (public/assets/leaves)
  Cursor leaf          Cursor.PNG                                     → cursor + hero leaf
  Farm photographs     DSCF2418 … DSCF2798 (12 files)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = sys.argv[1] if len(sys.argv) > 1 else "./supplied"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "public/assets/img")
LEAVES = os.path.join(ROOT, "public/assets/leaves")
MANIFEST = os.path.join(ROOT, "src/image-manifest.json")
os.makedirs(IMG, exist_ok=True); os.makedirs(LEAVES, exist_ok=True)
manifest = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}

def src(name):
    p = os.path.join(SRC, name)
    if not os.path.exists(p): sys.exit(f"missing supplied file: {p}")
    return Image.open(p)

def register(name, base, widths, q=82, alpha=False):
    base_w, base_h = base.size
    done = []
    for w in widths:
        if w > base_w: w = base_w
        h = round(base_h * w / base_w)
        im = base.resize((w, h), Image.LANCZOS)
        im.save(os.path.join(IMG, f"{name}-{w}.webp"), "WEBP", quality=q, method=6, **({"exact": True} if alpha else {}))
        done.append(w)
    done = sorted(set(done))
    manifest[name] = {"w": base_w, "h": base_h, "widths": done}
    print(f"  {name}: {base_w}x{base_h} -> {done}")

def trim(im, pad=8, thr=24):
    a = np.array(im.convert("RGBA"))[..., 3]
    ys, xs = np.where(a > thr)
    box = (max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad + 1, im.width), min(ys.max() + pad + 1, im.height))
    return im.crop(box)

def solid(im):
    """Pack art is ~99% opaque but stored at alpha 252/253; make it fully opaque and keep soft edges."""
    a = np.array(im.convert("RGBA"))
    a[..., 3] = np.where(a[..., 3] > 235, 255, a[..., 3])
    return Image.fromarray(a)

# ─────────────────────────────────────────────── Betel Brew packs
print("Betel Brew flavour packs")
for name, f in [("brew-raw", "F52B6C1A-F4E0-42DC-8098-7E9857C0D93B.PNG"), ("brew-clove", "A8F8DB1A-6D75-419A-9148-6ECB6B276B01.PNG"),
                ("brew-cinnamon", "F98EE858-DE67-4BDD-AEE6-0FD2663BD4ED.PNG"), ("brew-assorted", "B4C19938-1A8B-46A3-BC13-321E7D13420E.PNG")]:
    register(name, trim(solid(src(f))), [380, 640, 960], q=86, alpha=True)

# ─────────────────────────────────────────────── farm photographs
print("Farm photographs")
for name, f in [("farm-sun", "DSCF2418.jpg"), ("farm-path", "DSCF2427.jpg"), ("leaf-sunlit", "DSCF2466.jpg"), ("farm-rows", "DSCF2519.jpg"),
                ("farm-soil", "DSCF2568.jpg"), ("farmer-man", "DSCF2608.jpg"), ("farmer-hands", "DSCF2649.jpg"), ("farm-tunnel", "DSCF2676.jpg"),
                ("farmer-blue", "DSCF2719.jpg"), ("farmer-white", "DSCF2798.jpg"), ("leaf-dark", "DSCF2485.jpg"), ("farm-tunnel-2", "DSCF2706.jpg")]:
    register(name, src(f).convert("RGB"), [640, 1100, 1800], q=74)

# ─────────────────────────────────────────────── cursor + hero leaf (Cursor.PNG)
print("Cursor / hero leaf")
cur = trim(solid(src("Cursor.PNG")), pad=2)
register("leaf-hero", cur, [420, 760], q=88, alpha=True)
a = np.array(cur.convert("RGBA"))[..., 3] > 128
ys, xs = np.nonzero(a)
tip = int(np.argmin(xs + ys))
cw = 96; ch = round(cur.height * cw / cur.width)
cur.resize((cw, ch), Image.LANCZOS).save(os.path.join(IMG, "cursor-leaf.png"), optimize=True)
meta = {"w": cw, "h": ch, "tipX": round(float(xs[tip]) / cur.width, 4), "tipY": round(float(ys[tip]) / cur.height, 4)}
json.dump(meta, open(os.path.join(ROOT, "src/cursor-meta.json"), "w"))
print("  cursor-leaf.png", meta)

# ─────────────────────────────────────────────── individual leaves from the sheets
print("Leaf cut-outs")
KEEP = {  # a hand-picked set of sharp, well-lit leaves, mixed orientations and tones
    "A": [1, 2, 4, 10, 11, 12, 13, 14, 15, 18, 20, 22, 23, 25, 26, 27],
    "B": [1, 2, 3, 5, 7, 9, 10, 11, 14, 15],
}
SHEETS = {"A": "80C9BCAA-3EB9-4CB3-ABA7-FD954348C448.PNG", "B": "DD9FB9DD-B185-4CE8-B4BB-9AC6FCF21B95.PNG"}
for old in os.listdir(LEAVES): os.remove(os.path.join(LEAVES, old))
listing, k = [], 0
for key, f in SHEETS.items():
    im = src(f).convert("RGBA")
    alpha = np.array(im)[..., 3]
    lab, n = ndi.label(alpha > 40)
    objs = ndi.find_objects(lab)          # component numbers (1-based) are the ones used in KEEP
    for idx in KEEP[key]:
        sl = objs[idx - 1]
        mask = lab[sl] == idx
        arr = np.array(im.crop((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop)))
        arr[..., 3] = np.where(mask, np.where(arr[..., 3] > 235, 255, arr[..., 3]), 0)
        leaf = Image.fromarray(arr)
        scale = 340 / max(leaf.size)
        if scale < 1: leaf = leaf.resize((round(leaf.width * scale), round(leaf.height * scale)), Image.LANCZOS)
        k += 1
        fn = f"leaf-{k:02d}.webp"
        leaf.save(os.path.join(LEAVES, fn), "WEBP", quality=88, method=6, exact=True)
        listing.append({"f": fn, "w": leaf.width, "h": leaf.height})
json.dump(listing, open(os.path.join(ROOT, "src/leaf-set.json"), "w"))
print(f"  {k} leaves")

json.dump(manifest, open(MANIFEST, "w"), indent=1)
print("manifest updated:", len(manifest), "images")
