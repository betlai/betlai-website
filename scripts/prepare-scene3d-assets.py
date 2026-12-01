#!/usr/bin/env python3
"""
Assets for the 3D scroll scene on the Home page (src/scene3d/).

  python3 scripts/prepare-scene3d-assets.py

Reads   public/assets/leaves/*.webp        (the supplied leaf cut-outs, src/leaf-set.json)
        assets-src/candy-photo.png         (the supplied candy photo, transparent background)
Writes  public/assets/scene3d/leaves/L##.webp  the same leaves, turned so the mid-rib is vertical (the 3D leaf mesh folds along it)
        public/assets/scene3d/leaves.json      file, size and kind of each
        public/assets/scene3d/candy-640.webp   the candy photo, cropped to the candy, colours bled into the transparent edge
        public/assets/scene3d/pack-520.webp    the pouch artwork with colours bled into the transparent edge
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "public/assets")
OUT = os.path.join(SRC, "scene3d")
os.makedirs(os.path.join(OUT, "leaves"), exist_ok=True)


def sym_angle(alpha):
    """Angle (deg) that turns the leaf so its mirror-symmetry axis (the mid-rib) is vertical."""
    s = 96
    m = np.asarray(Image.fromarray(alpha).resize((s, s), Image.BILINEAR)).astype(np.float32) / 255
    ys, xs = np.mgrid[0:s, 0:s]
    w = m.sum() + 1e-6
    cx = (m * xs).sum() / w
    best = (-1, 0)
    big = Image.fromarray(alpha).resize((192, 192), Image.BILINEAR)
    for ang in range(-90, 90, 3):
        cy = (m * ys).sum() / w
        r = np.asarray(big.rotate(ang, resample=Image.BILINEAR, center=(cx * 2, cy * 2))).astype(np.float32) / 255
        f = np.roll(r[:, ::-1], int(round(192 - 2 * cx * 2)), axis=1)
        iou = np.minimum(r, f).sum() / (np.maximum(r, f).sum() + 1e-6)
        if iou > best[0]:
            best = (iou, ang)
    return best


def bleed(arr):
    mask = arr[..., 3] > 8
    idx = ndi.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    arr[..., :3] = arr[..., :3][idx[0], idx[1]]
    return arr


leafset = json.load(open(os.path.join(ROOT, "src/leaf-set.json")))
out = []
for i, l in enumerate(leafset):
    im = Image.open(os.path.join(SRC, "leaves", l["f"])).convert("RGBA")
    S = int(max(im.size) * 1.5)
    pad = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    pad.paste(im, ((S - im.width) // 2, (S - im.height) // 2))
    _, ang = sym_angle(np.asarray(pad)[..., 3])
    r = pad.rotate(ang, resample=Image.BICUBIC, expand=False)
    a = np.asarray(r)[..., 3]
    ys, xs = np.where(a > 8)
    r = r.crop((max(xs.min() - 3, 0), max(ys.min() - 3, 0), min(xs.max() + 4, S), min(ys.max() + 4, S)))
    kind = l.get("k", "leaf")
    if r.width > 1.12 * r.height and kind not in ("sprig", "pair"):
        r = r.rotate(90 if i % 2 == 0 else -90, expand=True, resample=Image.BICUBIC)
    if max(r.size) > 400:
        k = 400 / max(r.size)
        r = r.resize((round(r.width * k), round(r.height * k)), Image.LANCZOS)
    fn = f"L{i:02d}.webp"
    Image.fromarray(bleed(np.asarray(r).copy())).save(os.path.join(OUT, "leaves", fn), quality=84, method=6)
    out.append({"f": fn, "w": r.width, "h": r.height, "k": kind})
json.dump(out, open(os.path.join(OUT, "leaves.json"), "w"), separators=(",", ":"))
print("leaves", len(out))

# the candy photo
im = Image.open(os.path.join(ROOT, "assets-src/candy-photo.png")).convert("RGBA")
a = np.array(im)
ys, xs = np.where(a[..., 3] > 8)
pad = 6
c = im.crop((xs.min() - pad, ys.min() - pad, xs.max() + pad + 1, ys.max() + pad + 1))
arr = np.array(c)
arr[..., 3] = np.where(arr[..., 3] >= 250, 255, arr[..., 3])
c = Image.fromarray(bleed(arr))
W = 640
c = c.resize((W, round(c.height * W / c.width)), Image.LANCZOS)
c.save(os.path.join(OUT, "candy-640.webp"), quality=92, method=6)
print("candy", c.size)

# the pouch artwork (the 3D pouch is built from it)
pk = Image.open(os.path.join(SRC, "img/pack-candy-pouch-520.webp")).convert("RGBA")
Image.fromarray(bleed(np.asarray(pk).copy())).save(os.path.join(OUT, "pack-520.webp"), quality=93, method=6)
print("pack", pk.size)
