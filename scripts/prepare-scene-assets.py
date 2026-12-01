#!/usr/bin/env python3
"""
Assets for the Home scroll film (leaf → candy → pouch).

usage:
  python3 scripts/prepare-scene-assets.py --sheet <third leaf sheet .png> --pouch <ppt/media/image-13-2.png> --leaf <single leaf .png>

  --sheet  the leaf sheet with seedlings, leafy shoots, stemmed and curled leaves  → adds new leaf TYPES to
           public/assets/leaves and src/leaf-set.json (existing leaves are kept and tagged k:"leaf")
  --pouch  the Paan Mithai pouch art (520×806) → cuts the candy out of the artwork itself, so the candy that
           flies into the pack is the packaging's own candy, pixel for pixel, and records where it sits
  --leaf   the single transparent leaf (the cursor leaf) → the "unified" leaf the scattered leaves form,
           turned tip-up

Writes: public/assets/leaves/leaf-27…, public/assets/img/candy-cutout-*.webp, leaf-unify-*.webp,
        src/leaf-set.json,
        src/image-manifest.json
"""
import argparse, json, math, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ap = argparse.ArgumentParser()
ap.add_argument("--sheet", required=True); ap.add_argument("--pouch", required=True); ap.add_argument("--leaf", required=True)
A = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "public/assets/img"); LEAVES = os.path.join(ROOT, "public/assets/leaves")
MANIFEST = os.path.join(ROOT, "src/image-manifest.json"); LEAFSET = os.path.join(ROOT, "src/leaf-set.json")
manifest = json.load(open(MANIFEST))

# ───────────────────────────────────────────── new leaf types from the third sheet
KINDS = {
    "sprig":    [2, 3, 5],                                   # leafy young shoots on a stem
    "pair":     [29],                                        # two leaves on stems
    "stemmed":  [15, 21, 22, 26, 27, 28, 31, 32, 33, 34],    # long leaf stalks, curled / turned leaves
    "leaf":     [14, 16, 17, 25, 30],                        # more mature heart-shaped leaves
    "young":    [18, 19, 20],                                # small pale new leaves
}
sheet = Image.open(A.sheet).convert("RGBA")
arr = np.array(sheet); alpha = arr[..., 3]
lab, n = ndi.label(alpha > 120)
objs = ndi.find_objects(lab)
listing = json.load(open(LEAFSET))
for e in listing: e.setdefault("k", "leaf")
listing = [e for e in listing if int(e["f"][5:7]) <= 26]      # re-runnable: drop leaves added by an earlier run
k = 26
for kind, ids in KINDS.items():
    for idx in ids:
        sl = objs[idx - 1]
        pad = 3
        y0, y1 = max(sl[0].start - pad, 0), min(sl[0].stop + pad, alpha.shape[0])
        x0, x1 = max(sl[1].start - pad, 0), min(sl[1].stop + pad, alpha.shape[1])
        own = ndi.binary_dilation(lab[y0:y1, x0:x1] == idx, iterations=1) & (alpha[y0:y1, x0:x1] > 60)
        crop = arr[y0:y1, x0:x1].copy()
        crop[..., 3] = np.where(own, np.where(crop[..., 3] > 235, 255, crop[..., 3]), 0)
        im = Image.fromarray(crop)
        bb = im.getbbox(); im = im.crop(bb)
        cap = 420 if kind in ("sprig", "pair") else 340
        s = cap / max(im.size)
        if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        k += 1
        fn = f"leaf-{k:02d}.webp"
        im.save(os.path.join(LEAVES, fn), "WEBP", quality=88, method=6, exact=True)
        listing.append({"f": fn, "w": im.width, "h": im.height, "k": kind})
json.dump(listing, open(LEAFSET, "w"))
print("leaf set:", len(listing), {kk: sum(1 for e in listing if e["k"] == kk) for kk in KINDS})

# ───────────────────────────────────────────── helpers
def outline(im, n=72):
    """Outer silhouette as n points around the centroid, normalised to a square (0–100) that the shape's larger side fills."""
    a = np.array(im.convert("RGBA"))[..., 3] > 128
    ys, xs = np.nonzero(a)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    cx, cy = xs.mean(), ys.mean()
    side = max(x1 - x0, y1 - y0)
    bx, by = (x0 + x1) / 2, (y0 + y1) / 2
    H, W = a.shape
    rad = []
    for i in range(n):
        th = 2 * math.pi * i / n - math.pi / 2          # start at the top, clockwise on screen
        r = 0.0
        for rr in np.arange(0, max(W, H), 0.5):
            x = int(round(cx + rr * math.cos(th))); y = int(round(cy + rr * math.sin(th)))
            if x < 0 or y < 0 or x >= W or y >= H: break
            if a[y, x]: r = rr
        rad.append(r)
    rad = np.array(rad)
    rad = (np.roll(rad, 1) + 2 * rad + np.roll(rad, -1)) / 4  # smooth a little
    pts = []
    for i, r in enumerate(rad):
        th = 2 * math.pi * i / n - math.pi / 2
        x = cx + r * math.cos(th); y = cy + r * math.sin(th)
        pts.append([round(50 + (x - bx) / side * 100, 1), round(50 + (y - by) / side * 100, 1)])
    return pts, (int(x1 - x0), int(y1 - y0))

def register(name, base, widths, q=88):
    for w in widths:
        h = round(base.height * w / base.width)
        base.resize((w, h), Image.LANCZOS).save(os.path.join(IMG, f"{name}-{w}.webp"), "WEBP", quality=q, method=6, exact=True)
    manifest[name] = {"w": base.width, "h": base.height, "widths": sorted(widths)}

meta = {}

# ───────────────────────────────────────────── the candy, cut out of the pouch artwork
pouch = Image.open(A.pouch).convert("RGBA")
PW, PH = pouch.size
rgb = np.array(pouch).astype(float)[..., :3] / 255
mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn + 1e-6
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
sat = d / (mx + 1e-6)
yy, xx = np.mgrid[0:PH, 0:PW]
ell = ((xx - 267) / 70) ** 2 + ((yy - 534) / 50) ** 2 <= 1.0       # the candy sits here on the pack
m = ell & (hue < 80) & (sat > 0.30) & (mx > 0.30)                  # candy is yellow-olive; the leaves around it are green
m = ndi.binary_opening(m, iterations=2)
lb, nn = ndi.label(m)
sizes = ndi.sum(m, lb, range(1, nn + 1))
cm = lb == (1 + int(np.argmax(sizes)))
cm = ndi.binary_fill_holes(ndi.binary_closing(cm, iterations=4))
core = ndi.binary_erosion(cm, iterations=1)
# colours at the very edge bleed from the leaves behind: replace them with the nearest inner colour
idx = ndi.distance_transform_edt(~core, return_indices=True)[1]
pix = np.array(pouch)[..., :3][idx[0], idx[1]]
# a smooth outline: blur the mask (thin spurs vanish), cut at 50 %, then anti-alias after the 3x enlargement
sm = ndi.gaussian_filter(cm.astype(float), 1.5)
ys, xs = np.nonzero(sm > 0.5)
bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
K = 3
rgb_c = Image.fromarray(pix.astype(np.uint8)).crop((bx0, by0, bx1, by1))
rgb_up = rgb_c.resize((rgb_c.width * K, rgb_c.height * K), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.6, percent=28, threshold=3))
sm_c = Image.fromarray((sm[by0:by1, bx0:bx1] * 255).astype(np.uint8)).resize((rgb_c.width * K, rgb_c.height * K), Image.BICUBIC)
a_up = np.clip((np.array(sm_c).astype(float) / 255 - 0.5) / 0.1 + 0.5, 0, 1)
candy_up = Image.merge("RGBA", (*rgb_up.split(), Image.fromarray((a_up * 255).astype(np.uint8))))
register("candy-cutout", candy_up, [260, candy_up.width])
c_pts, c_size = outline(candy_up)
meta["candy"] = {"w": c_size[0], "h": c_size[1], "pts": c_pts}
meta["target"] = {"cx": round(float((bx0 + bx1) / 2 / PW), 4), "cy": round(float((by0 + by1) / 2 / PH), 4), "w": round(float((bx1 - bx0) / PW), 4), "h": round(float((by1 - by0) / PH), 4)}
print("candy", candy_up.size, "on pouch", meta["target"])

# ───────────────────────────────────────────── the unified leaf (tip up)
leaf = Image.open(A.leaf).convert("RGBA")
leaf = leaf.crop(leaf.getbbox())
la = np.array(leaf)
la[..., 3] = np.where(la[..., 3] > 235, 255, la[..., 3])
leaf = Image.fromarray(la)
aa = la[..., 3] > 128
ys, xs = np.nonzero(aa)
tip = int(np.argmin(xs + ys))                                       # the tip of the cursor leaf is its top-left point
ang = math.degrees(math.atan2(-(ys[tip] - ys.mean()), (xs[tip] - xs.mean())))   # direction of the tip, counter-clockwise from +x
rot = 90 - ang                                                       # turn it counter-clockwise until the tip points up
leaf = leaf.rotate(rot, expand=True, resample=Image.BICUBIC)
leaf = leaf.crop(leaf.getbbox())
register("leaf-unify", leaf, [420, 760])
l_pts, l_size = outline(leaf)
meta["leaf"] = {"w": l_size[0], "h": l_size[1], "pts": l_pts}
print("leaf-unify", leaf.size, "rotated", round(rot, 1))

# (the 2D scene that used these outlines was removed with the first animation, so src/scene-meta.json is no longer written)
json.dump(manifest, open(MANIFEST, "w"), indent=1)
print("done")
