"""Olah sprite kijang: transparan, trim, anchor, ekspor WebP.

Pakai: python tools/process_kijang.py
Input : assets-source/kijang/*.png (tidak diubah)
Output: public/assets/kijang/*.webp + kijang.json, _preview/*.png
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-source", "kijang")
OUT = os.path.join(ROOT, "public", "assets", "kijang")
PREV = os.path.join(ROOT, "_preview")
os.makedirs(OUT, exist_ok=True)
os.makedirs(PREV, exist_ok=True)

GAME = ["run1", "run2", "jump", "left", "right", "hit"]
UI = ["idle", "gameover"]
SCALE = 512 / 1254        # skala sama untuk semua sprite supaya ukuran seragam
SCALE_HD = 1024 / 1254    # versi besar untuk layar UI di TV
PAD = 6


def remove_white_bg(rgb):
    """RGB berlatar putih -> RGBA transparan, termasuk celah tertutup (mis. di dalam ekor)."""
    a = rgb.astype(np.int32)
    mn = a.min(axis=2)
    mx = a.max(axis=2)
    whiteish = (mn >= 225) & ((mx - mn) <= 18)
    lab, n = ndi.label(whiteish)
    h, w = whiteish.shape
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sizes = ndi.sum(whiteish, lab, index=np.arange(1, n + 1))
    lum = 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]
    bg = np.zeros_like(whiteish)
    for i in range(1, n + 1):
        if i in border:
            bg |= lab == i
        elif sizes[i - 1] >= 150:
            # celah tertutup: latar hanya bila dikelilingi garis gelap (kilau putih dikelilingi warna cerah)
            comp = lab == i
            ring = ndi.binary_dilation(comp, iterations=4) & ~ndi.binary_dilation(comp, iterations=1)
            if np.median(lum[ring]) < 70:
                bg |= comp
    # pita tepi 2 px di sekitar latar: pisahkan warna dari putih (unmatting)
    band = ndi.binary_dilation(bg, iterations=2) & ~bg
    alpha = np.ones((h, w), np.float32)
    alpha[bg] = 0.0
    est = np.clip((245.0 - mn) / (245.0 - 110.0), 0.0, 1.0)
    alpha[band] = est[band]
    out = a.astype(np.float32)
    al = np.maximum(alpha, 0.05)[..., None]
    fg = (out - (1.0 - al) * 255.0) / al
    out[band] = np.clip(fg[band], 0, 255)
    rgba = np.dstack([out, alpha * 255.0]).clip(0, 255).astype(np.uint8)
    return rgba


def clean_alpha(rgba):
    """Buang halo alpha sangat tipis dan serpihan kecil terlepas."""
    a = rgba[:, :, 3].copy()
    a[a < 24] = 0
    keep = a > 0
    lab, n = ndi.label(keep)
    if n:
        sizes = ndi.sum(keep, lab, index=np.arange(1, n + 1))
        small = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s < 120])
        a[small] = 0
    rgba[:, :, 3] = a
    rgba[a == 0, :3] = 0
    return rgba


def anchor_x(alpha, trimmed_offset_x):
    """x tengah kepala/tanduk: tengah baris-baris teratas (25% tinggi)."""
    ys, xs = np.where(alpha > 20)
    top = ys.min() + (ys.max() - ys.min()) * 0.25
    sel = ys <= top
    return float((xs[sel].min() + xs[sel].max()) / 2.0 - trimmed_offset_x)


def process(name, is_ui):
    im = Image.open(os.path.join(SRC, name + ".png"))
    arr = np.array(im.convert("RGBA" if im.mode == "RGBA" else "RGB"))
    if arr.shape[2] == 3:
        arr = remove_white_bg(arr)
    arr = clean_alpha(arr)
    alpha = arr[:, :, 3]
    ys, xs = np.where(alpha > 20)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    x0p, y0p = max(x0 - PAD, 0), max(y0 - PAD, 0)
    x1p, y1p = min(x1 + PAD, arr.shape[1] - 1), min(y1 + PAD, arr.shape[0] - 1)
    crop = arr[y0p:y1p + 1, x0p:x1p + 1]
    ax = anchor_x(alpha, x0p)          # px pada gambar asli ter-trim
    ay = float(y1 - y0p)               # dasar kuku
    result = {}
    variants = [("", SCALE)] + ([("_hd", SCALE_HD)] if is_ui else [])
    for suf, s in variants:
        w = max(1, round(crop.shape[1] * s))
        h = max(1, round(crop.shape[0] * s))
        img = Image.fromarray(crop, "RGBA").resize((w, h), Image.LANCZOS)
        fn = f"{name}{suf}.webp"
        img.save(os.path.join(OUT, fn), "WEBP", quality=90, method=6, alpha_quality=100)
        result[suf or "base"] = {
            "file": fn, "w": w, "h": h,
            "anchorX": round(ax * s, 1), "anchorY": round(ay * s, 1),
            "kb": round(os.path.getsize(os.path.join(OUT, fn)) / 1024, 1),
        }
        if suf == "":
            full = Image.fromarray(arr, "RGBA")
            for tag, col in (("dark", (22, 22, 34, 255)), ("light", (245, 235, 215, 255))):
                bgim = Image.new("RGBA", full.size, col)
                bgim.alpha_composite(full)
                bgim.convert("RGB").resize((627, 627), Image.LANCZOS).save(
                    os.path.join(PREV, f"{name}_{tag}.png"))
    return result


def main():
    meta = {"scale": round(SCALE, 5), "sprites": {}}
    for n in GAME + UI:
        meta["sprites"][n] = process(n, n in UI)
        print(n, meta["sprites"][n]["base"])
    with open(os.path.join(OUT, "kijang.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)
    tot = sum(v["kb"] for s in meta["sprites"].values() for v in s.values())
    print("total KB", round(tot, 1))


if __name__ == "__main__":
    sys.exit(main())
