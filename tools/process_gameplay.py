"""Aset gameplay tambahan: sprite pengejar (Rahwana, SEMENTARA), ikon power-up boost, dan 4 efek suara.

Pakai: python tools/process_gameplay.py
Sprite pengejar masih sementara: diturunkan dari TOKOH UTAMA/RAHWANA.png (tampak depan) dengan 4 frame lari
(angguk, miring, peregangan). Ganti dengan sprite asli bernama sama (chaser_rahwana_1..4.webp) tanpa mengubah kode.
"""
import json
import math
import os

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V3 = os.path.join(ROOT, "assets-source", "lokacita-vol3")
CH = os.path.join(ROOT, "public", "assets", "characters")
SFX = os.path.join(ROOT, "public", "audio", "sfx")
os.makedirs(CH, exist_ok=True)
meta = {}

# ---------------------------------------------------------------- Rahwana pengejar (sementara)
src = Image.open(os.path.join(V3, "TOKOH UTAMA", "RAHWANA.png")).convert("RGBA")
a = np.array(src)[:, :, 3]
ys, xs = np.where(a > 20)
src = src.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
H = 540
base = src.resize((round(src.width * H / src.height), H), Image.LANCZOS)
CW, CHH, FEET = 560, 640, 600
frames = []
for k in range(4):
    ph = 2 * math.pi * k / 4
    bob = abs(math.sin(ph / 1.0)) * 18                       # melompat tiap langkah
    sx = 1 - 0.035 * math.cos(2 * ph)                         # peregangan kecil
    sy = 1 + 0.035 * math.cos(2 * ph)
    rot = 5.0 * math.sin(ph)                                  # miring bergantian
    im = base.resize((round(base.width * sx), round(base.height * sy)), Image.LANCZOS)
    pad = Image.new("RGBA", (im.width + 160, im.height + 160), (0, 0, 0, 0))
    pad.alpha_composite(im, (80, 80))
    pad = pad.rotate(rot, resample=Image.BICUBIC, center=(pad.width / 2, 80 + im.height))
    canvas = Image.new("RGBA", (CW, CHH), (0, 0, 0, 0))
    canvas.alpha_composite(pad, (round(CW / 2 - pad.width / 2), round(FEET - bob - (80 + im.height))))
    name = f"chaser_rahwana_{k + 1}"
    canvas.save(os.path.join(CH, name + ".webp"), "WEBP", quality=90, method=6, alpha_quality=100)
    frames.append({"key": f"characters/{name}", "file": f"characters/{name}.webp", "w": CW, "h": CHH, "anchorX": CW / 2, "anchorY": FEET})
meta["chaser"] = frames

# ---------------------------------------------------------------- ikon power-up boost
def boost_orb(size=240):
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    navy = (24, 24, 56, 255)
    d.ellipse((6, 6, S - 6, S - 6), fill=navy)
    d.ellipse((S * 0.04, S * 0.04, S * 0.96, S * 0.96), fill=(255, 214, 40, 255))          # cincin emas
    R = S * 0.43
    for i in range(int(R)):                                                                   # isi biru radial
        t = i / R
        col = (int(74 + (8 - 74) * t), int(163 + (119 - 163) * t), 255 if t < 0.8 else int(255 - 40 * (t - 0.8) / 0.2), 255)
        r = R - i
        d.ellipse((S / 2 - r, S / 2 - r, S / 2 + r, S / 2 + r), fill=col)
    d.ellipse((S * 0.07, S * 0.07, S * 0.93, S * 0.93), outline=navy, width=S // 60)
    cx = S / 2
    for k, yy in enumerate((0.60, 0.43, 0.26)):                                               # tiga chevron ke atas
        w = S * (0.26 - k * 0.03)
        pts = [(cx - w, S * (yy + 0.08)), (cx, S * (yy - 0.02)), (cx + w, S * (yy + 0.08)), (cx + w, S * (yy + 0.17)), (cx, S * (yy + 0.07)), (cx - w, S * (yy + 0.17))]
        d.polygon(pts, fill=(255, 255, 255, 255), outline=navy)
        d.line(pts + [pts[0]], fill=navy, width=S // 70, joint="curve")
    d.arc((S * 0.16, S * 0.14, S * 0.84, S * 0.84), 200, 250, fill=(255, 255, 255, 230), width=S // 40)   # kilau
    return im.resize((size, size), Image.LANCZOS)

orb = boost_orb()
orb.save(os.path.join(CH, "powerup_boost.webp"), "WEBP", quality=92, method=6, alpha_quality=100)
meta["boost"] = {"key": "characters/powerup_boost", "file": "characters/powerup_boost.webp", "w": 240, "h": 240, "anchorX": 120, "anchorY": 120}

with open(os.path.join(ROOT, "public", "assets", "gameplay.json"), "w", encoding="utf-8") as f:
    json.dump(meta, f, indent=2)

# ---------------------------------------------------------------- efek suara baru (CC0, dari paket yang sama)
K = os.path.join(ROOT, "assets-source", "sfx-src", "kenney-interface", "x", "kenney-interface-sounds-master", "addons", "kenney_interface_sounds")
O = os.path.join(ROOT, "assets-source", "sfx-src", "oga-coinget", "x")
jobs = {
    "sfx_boost": (os.path.join(O, "Rise03.aif"), 1.2),
    "sfx_boost_end": (os.path.join(K, "minimize_002.wav"), 0.45),
    "sfx_levelup": (os.path.join(K, "confirmation_002.wav"), 0.6),
    "sfx_smash": (os.path.join(K, "glass_003.wav"), 0.35),
}
for name, (path, mx) in jobs.items():
    d, sr = sf.read(path)
    if d.ndim > 1:
        d = d.mean(axis=1)
    idx = np.where(abs(d) > 0.01 * abs(d).max())[0]
    d = d[idx[0]:][: int(mx * sr)]
    d = d / abs(d).max() * 0.8
    n = int(0.005 * sr); d[:n] *= np.linspace(0, 1, n)
    n = int(0.03 * sr); d[-n:] *= np.linspace(1, 0, n)
    sf.write(os.path.join(SFX, name + ".wav"), d.astype("float32"), sr, subtype="PCM_16")
    print(name, round(len(d) / sr, 2), "s")

# pratinjau
S = Image.new("RGBA", (1500, 700), (50, 40, 80, 255))
for i, fr in enumerate(frames):
    im = Image.open(os.path.join(CH, os.path.basename(fr["file"]))).convert("RGBA"); im.thumbnail((300, 380))
    S.alpha_composite(im, (i * 320 + 10, 10))
S.alpha_composite(orb, (20, 440))
S.convert("RGB").save(os.path.join(ROOT, "_preview", "gameplay_assets.png"))
print("ok")
