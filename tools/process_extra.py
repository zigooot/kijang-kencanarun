"""Olah aset tambahan: mahkota (filter wajah) dan frame webcam (awan), dari JPEG berlatar putih ke WebP transparan.

Pakai: python tools/process_extra.py
Sumber: assets-source/aset-tambahan
Output: public/assets/ui/crown.webp, webcam_frame.webp, webcam_mask.webp, extra.json
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-source", "aset-tambahan")
OUT = os.path.join(ROOT, "public", "assets", "ui")
os.makedirs(OUT, exist_ok=True)
BG = 247          # nilai latar putih-kusam pada kedua JPEG
TOL = 5


def cut(rgb, pocket_min=150):
    """Hapus latar. Mengembalikan (rgba, mask_latar_dalam). Isi putih yang lebih terang dari latar (awan/kilau) dipertahankan."""
    a = rgb.astype(np.int32)
    mn, mx = a.min(axis=2), a.max(axis=2)
    is_bg = (np.abs(a - BG).max(axis=2) <= TOL)
    lab, n = ndi.label(is_bg)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sizes = ndi.sum(is_bg, lab, index=np.arange(1, n + 1))
    lum = 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]
    outer = np.zeros_like(is_bg)
    inner = np.zeros_like(is_bg)
    biggest, biggest_size = None, 0
    for i in range(1, n + 1):
        comp = lab == i
        if i in border:
            outer |= comp
        elif sizes[i - 1] >= pocket_min:
            ring = ndi.binary_dilation(comp, iterations=4) & ~ndi.binary_dilation(comp, iterations=1)
            if np.median(lum[ring]) < 70:        # dikelilingi garis gelap = celah/bukaan, bukan kilau
                inner |= comp
                if sizes[i - 1] > biggest_size:
                    biggest, biggest_size = comp, sizes[i - 1]
    bg = outer | inner
    band = ndi.binary_dilation(bg, iterations=2) & ~bg
    alpha = np.ones(mn.shape, np.float32)
    alpha[bg] = 0
    est = np.clip((BG - 4 - mn) / (BG - 4 - 70.0), 0, 1)
    alpha[band] = est[band]
    out = a.astype(np.float32)
    al = np.maximum(alpha, 0.05)[..., None]
    fg = (out - (1 - al) * BG) / al
    out[band] = np.clip(fg[band], 0, 255)
    rgba = np.dstack([out, alpha * 255]).clip(0, 255).astype(np.uint8)
    rgba[alpha == 0, :3] = 0
    return rgba, (biggest if biggest is not None else inner)


def trim(arr, pad=6):
    ys, xs = np.where(arr[:, :, 3] > 20)
    return arr[max(ys.min() - pad, 0):ys.max() + pad + 1, max(xs.min() - pad, 0):xs.max() + pad + 1]


meta = {}

# ---- mahkota
crown, _ = cut(np.array(Image.open(os.path.join(SRC, "mahkota.jpeg")).convert("RGB")))
c = trim(crown)
im = Image.fromarray(c, "RGBA")
im = im.resize((640, round(640 * im.height / im.width)), Image.LANCZOS)
im.save(os.path.join(OUT, "crown.webp"), "WEBP", quality=92, method=6, alpha_quality=100)
meta["crown"] = {"file": "ui/crown.webp", "w": im.width, "h": im.height,
                 "anchorX": 0.5, "anchorY": 0.80}      # titik pasang: tengah pita bawah mahkota

# ---- frame webcam
frame_rgb = np.array(Image.open(os.path.join(SRC, "webcam.jpeg")).convert("RGB"))
frame, opening = cut(frame_rgb, pocket_min=5000)
H, W = opening.shape
ys, xs = np.where(opening)
box = [xs.min() / W, ys.min() / H, (xs.max() + 1) / W, (ys.max() + 1) / H]
fr = Image.fromarray(frame, "RGBA").resize((960, 540), Image.LANCZOS)
fr.save(os.path.join(OUT, "webcam_frame.webp"), "WEBP", quality=92, method=6, alpha_quality=100)
mask = ndi.binary_dilation(opening, iterations=5)          # sedikit masuk ke bawah garis frame, tanpa celah
m = np.zeros((H, W, 4), np.uint8)
m[..., :3] = 255
m[..., 3] = mask * 255
Image.fromarray(m, "RGBA").resize((960, 540), Image.LANCZOS).save(
    os.path.join(OUT, "webcam_mask.webp"), "WEBP", quality=90, method=6, alpha_quality=100)
meta["frame"] = {"file": "ui/webcam_frame.webp", "mask": "ui/webcam_mask.webp", "w": 960, "h": 540,
                 "opening": {"x0": round(box[0], 4), "y0": round(box[1], 4), "x1": round(box[2], 4), "y1": round(box[3], 4)}}

with open(os.path.join(OUT, "extra.json"), "w", encoding="utf-8") as f:
    json.dump(meta, f, indent=2)
print(json.dumps(meta, indent=2))
for n in ("crown", "webcam_frame", "webcam_mask"):
    p = os.path.join(OUT, n + ".webp")
    print(n, os.path.getsize(p) // 1024, "KB")

# pratinjau di latar gelap dan terang
os.makedirs(os.path.join(ROOT, "_preview"), exist_ok=True)
for tag, col in (("dark", (22, 22, 34, 255)), ("light", (120, 200, 90, 255))):
    S = Image.new("RGBA", (1000, 420), col)
    cr = Image.open(os.path.join(OUT, "crown.webp")).convert("RGBA"); cr.thumbnail((380, 380))
    S.alpha_composite(cr, (10, 20))
    f2 = Image.open(os.path.join(OUT, "webcam_frame.webp")).convert("RGBA"); f2.thumbnail((580, 330))
    S.alpha_composite(f2, (400, 40))
    S.convert("RGB").save(os.path.join(ROOT, "_preview", f"extra_{tag}.png"))
