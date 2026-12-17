"""Olah aset dunia (ambience, rintangan, karakter, UI) dari ASSET LOKACITA ke public/assets.

Pakai: python tools/process_world.py
Output: public/assets/{sky,decor,obstacles,characters,ui}/*.webp + public/assets/assets.json
Sumber asli tidak diubah.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V3 = os.path.join(ROOT, "assets-source", "lokacita-vol3")
AMB = os.path.join(V3, "ASET AMBIENCE")
OUT = os.path.join(ROOT, "public", "assets")
PREV = os.path.join(ROOT, "_preview")
for d in ("sky", "decor", "obstacles", "characters", "ui"):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)
os.makedirs(PREV, exist_ok=True)

manifest = {}


def find(folder, prefix):
    for f in os.listdir(folder):
        if f.startswith(prefix):
            return os.path.join(folder, f)
    raise FileNotFoundError(prefix)


def load(path):
    return Image.open(path).convert("RGBA")


def trim(im, pad=4):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 20)
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, im.width)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, im.height)
    return im.crop((x0, y0, x1, y1))


def fit(im, max_w=None, max_h=None):
    s = 1.0
    if max_h:
        s = min(s, max_h / im.height)
    if max_w:
        s = min(s, max_w / im.width)
    if s < 1.0:
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    return im


def clean(im):
    a = np.array(im)
    al = a[:, :, 3]
    al[al < 24] = 0
    a[al == 0, :3] = 0
    return Image.fromarray(a, "RGBA")


def fade_edges(im, left=0, right=0):
    """Pudarkan tepi potongan (px) supaya tidak ada tepi vertikal keras."""
    a = np.array(im).astype(np.float32)
    w = a.shape[1]
    if left:
        ramp = np.clip(np.arange(w) / left, 0, 1)
        a[:, :, 3] *= ramp[None, :]
    if right:
        ramp = np.clip((w - 1 - np.arange(w)) / right, 0, 1)
        a[:, :, 3] *= ramp[None, :]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def save(im, cat, name, anchor="bottom", q=88, **extra):
    fn = f"{name}.webp"
    path = os.path.join(OUT, cat, fn)
    im.save(path, "WEBP", quality=q, method=6, alpha_quality=100)
    ax, ay = {
        "bottom": (im.width / 2, im.height),
        "center": (im.width / 2, im.height / 2),
        "top": (im.width / 2, 0),
    }[anchor]
    manifest[f"{cat}/{name}"] = {
        "file": f"{cat}/{fn}", "w": im.width, "h": im.height,
        "anchorX": round(ax, 1), "anchorY": round(ay, 1),
        "kb": round(os.path.getsize(path) / 1024, 1), **extra,
    }
    return im


def split_components(im, dilate=14, min_area=4000):
    arr = np.array(im)
    a = arr[:, :, 3] > 20
    grown = ndi.binary_dilation(a, iterations=dilate)
    lab, n = ndi.label(grown)
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), start=1):
        mask = (lab == i) & a                       # hanya piksel milik komponen ini
        if mask[sl].sum() < min_area:
            continue
        sub = arr[sl].copy()
        keep = ndi.binary_dilation(mask[sl], iterations=2)
        sub[~keep] = 0
        out.append(((sl[0].start // 200, sl[1].start), Image.fromarray(sub, "RGBA")))
    out.sort(key=lambda t: t[0])
    return [c for _, c in out]


# ---------------------------------------------------------------- langit
def do_sky():
    sky = Image.open(find(AMB, "5b40296d")).convert("RGB")      # 1024x1536 potret
    # tiga kandidat potongan 16:9; dipilih setelah dilihat (lihat _preview/sky_crops.png)
    crop = sky.crop((0, SKY_Y, 1024, SKY_Y + 576)).convert("RGBA")
    save(crop, "sky", "backdrop_sunset", anchor="center", q=85)
    sheet = Image.new("RGB", (1536, 288), (0, 0, 0))
    for k, y in enumerate((300, 560, 820)):
        sheet.paste(sky.crop((0, y, 1024, y + 576)).resize((512, 288)), (k * 512, 0))
    sheet.save(os.path.join(PREV, "sky_crops.png"))

    clouds = split_components(load(find(AMB, "Vibrant Sunset Cloud")), dilate=1, min_area=5000)
    for i, c in enumerate(clouds):
        save(fit(clean(trim(c)), max_w=512), "sky", f"cloud_sunset_{i + 1}", anchor="center")
    for i, f in enumerate(("awan.png", "awan2.png", "awan 3.png")):
        im = clean(trim(load(os.path.join(AMB, f))))
        save(fit(im, max_w=420), "sky", f"cloud_white_{i + 1}", anchor="center")


SKY_Y = 560


# ---------------------------------------------------------------- dekor
def do_decor():
    items = {
        "tree_a": ("b823d172", dict(max_h=900)),
        "tree_b": ("ed2c8445", dict(max_h=900)),
        "tree_vine_lantern": ("0c4ba73d", dict(max_h=900)),
        "garland_lantern": ("275862ac", dict(max_h=640)),
        "garland_vine": ("94ed82d4", dict(max_w=1400)),
        "bush_strip": ("c598353d", dict(max_w=1400)),
        "bush_strip_trees": ("de335dfe", dict(max_w=1400)),
        "ornament_flower": ("2b8fb38a", dict(max_w=900)),
        "sparkles": ("f9c09a64", dict(max_w=640)),
    }
    for name, (pre, kw) in items.items():
        im = clean(trim(load(find(AMB, pre))))
        save(fit(im, **kw), "decor", name, anchor="top" if name.startswith("garland") else "bottom")

    # gapura festival dari lembar Fantasy Festival (bagian bawah)
    fest = load(find(AMB, "Fantasy Festival"))
    gate = clean(trim(fest.crop((0, 470, fest.width, fest.height))))
    save(fit(gate, max_w=1400), "decor", "festival_gate", anchor="bottom")
    top = clean(trim(fest.crop((0, 0, fest.width, 470))))
    save(fit(top, max_w=1200), "sky", "cloud_sunset_band", anchor="center")


# ---------------------------------------------------------------- rintangan alam
def do_obstacles():
    strip = load(find(AMB, "05c806c5"))   # 2172x724 semak berbatu
    left = fade_edges(clean(trim(strip.crop((0, 0, 620, strip.height)))), right=40)
    right = fade_edges(clean(trim(strip.crop((1550, 0, strip.width, strip.height)))), left=40)
    save(fit(left, max_h=420), "obstacles", "rock_bush_a", anchor="bottom")
    save(fit(right, max_h=420), "obstacles", "rock_bush_b", anchor="bottom")
    lotus = clean(trim(load(find(AMB, "3f22da5e"))))
    save(fit(lotus, max_h=420), "obstacles", "lotus_bush", anchor="bottom")


# ---------------------------------------------------------------- karakter
def do_characters():
    tokoh = os.path.join(V3, "TOKOH UTAMA")
    for name, fn, h in (("rahwana", "RAHWANA.png", 560), ("sarpakenaka", "SARPAKENAKA.png", 560),
                        ("trijata", "TRIJATA.png", 560), ("rama", "RAMA.png", 520)):
        im = clean(trim(load(os.path.join(tokoh, fn))))
        save(fit(im, max_h=h), "characters", f"block_{name}", anchor="bottom")
    side = os.path.join(V3, "KARAKTER SAMPINGAN")
    for k, pre in enumerate(("50c60e4c", "adc80ced", "fea5b180", "87c12180", "f9de605d"), start=1):
        im = clean(trim(load(find(side, pre))))
        save(fit(im, max_h=400), "characters", f"monkey_{k}", anchor="bottom")
    han = os.path.join(V3, "HANOMAN")
    for k, pre in enumerate(("3832528a", "98d2d307", "b67a2ddf"), start=1):
        im = clean(trim(load(find(han, pre))))
        save(fit(im, max_h=520), "characters", f"hanoman_{k}", anchor="bottom")


# ---------------------------------------------------------------- koin (digambar kode)
def gold_coin(size=160):
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    navy = (24, 24, 56, 255)
    d.ellipse((8, 8, S - 8, S - 8), fill=navy)
    for i in range(S // 2 - 20):          # gradien emas radial
        t = i / (S // 2 - 20)
        col = (int(255 - 25 * t), int(214 - 50 * t), int(60 - 20 * t), 255)
        r = S // 2 - 20 - i
        d.ellipse((S / 2 - r, S / 2 - r, S / 2 + r, S / 2 + r), fill=col)
    d.ellipse((S * 0.14, S * 0.14, S * 0.86, S * 0.86), outline=(200, 130, 20, 255), width=S // 28)
    cx = cy = S / 2
    for k in range(6):                    # bunga di tengah
        ang = k * math.pi / 3
        px, py = cx + math.cos(ang) * S * 0.14, cy + math.sin(ang) * S * 0.14
        d.ellipse((px - S * 0.085, py - S * 0.085, px + S * 0.085, py + S * 0.085), fill=(255, 120, 150, 255),
                  outline=(190, 60, 100, 255), width=S // 90)
    d.ellipse((cx - S * 0.07, cy - S * 0.07, cx + S * 0.07, cy + S * 0.07), fill=(255, 236, 120, 255),
              outline=(200, 130, 20, 255), width=S // 90)
    d.arc((S * 0.2, S * 0.2, S * 0.8, S * 0.8), 200, 260, fill=(255, 255, 230, 255), width=S // 24)  # kilau
    return im.resize((size, size), Image.LANCZOS)


def gem_flower(size=200):
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    navy = (24, 24, 56, 255)
    cx = cy = S / 2
    for layer, (rad, col) in enumerate(((0.30, (255, 96, 150, 255)), (0.20, (255, 150, 190, 255)))):
        for k in range(8):
            ang = k * math.pi / 4 + layer * math.pi / 8
            px, py = cx + math.cos(ang) * S * rad, cy + math.sin(ang) * S * rad
            r = S * (0.17 - layer * 0.03)
            d.ellipse((px - r - 6, py - r - 6, px + r + 6, py + r + 6), fill=navy)
            d.ellipse((px - r, py - r, px + r, py + r), fill=col)
    r = S * 0.13
    d.ellipse((cx - r - 8, cy - r - 8, cx + r + 8, cy + r + 8), fill=navy)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 214, 60, 255))
    d.ellipse((cx - r * 0.5, cy - r * 0.6, cx, cy - r * 0.1), fill=(255, 250, 200, 255))
    return im.resize((size, size), Image.LANCZOS)


def do_coins():
    save(gold_coin(160), "characters", "coin", anchor="center")
    save(gem_flower(220), "characters", "coin_big", anchor="center")


# ---------------------------------------------------------------- UI
def do_ui():
    heads = [("Cheerful Crowned Bearded", "avatar_raja"), ("Cheerful Crowned Deer", "avatar_kijang"),
             ("Cheerful Monkey King", "avatar_raja_kera"), ("Happy Crowned Elephant", "avatar_gajah"),
             ("Laughing Crowned Bird", "avatar_garuda"), ("Winking Crowned Deer", "avatar_kijang_kedip")]
    logo_dir = os.path.join(V3, "LOGO")
    for pre, name in heads:
        im = clean(trim(load(find(logo_dir, pre))))
        s = max(im.size)
        sq = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        sq.alpha_composite(im, ((s - im.width) // 2, (s - im.height) // 2))
        save(sq.resize((160, 160), Image.LANCZOS), "ui", name, anchor="center")
    extra = os.path.join(ROOT, "assets-source", "logo-extra")
    logo = clean(trim(load(os.path.join(extra, "Lokacita Monkey Mascot Logo.png"))))
    save(fit(logo, max_w=768), "ui", "logo_lokacita", anchor="center")
    for fn, name in (("Joyful Monkey King Party Sticker.png", "sticker_party"),
                     ("Laughing Crowned Monkey Sticker.png", "sticker_laugh")):
        st = clean(trim(load(os.path.join(extra, fn))))
        save(fit(st, max_h=512), "ui", name, anchor="center")
    ornament = clean(trim(load(find(AMB, "2b8fb38a"))))
    save(fit(ornament, max_w=700), "ui", "ornament", anchor="center")


def main():
    for fn in (do_sky, do_decor, do_obstacles, do_characters, do_coins, do_ui):
        fn()
    with open(os.path.join(OUT, "assets.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    total = sum(v["kb"] for v in manifest.values())
    print(len(manifest), "file,", round(total), "KB")
    for k, v in manifest.items():
        print(f"{k:34s} {v['w']:5d}x{v['h']:<5d} {v['kb']:7.1f} KB")


if __name__ == "__main__":
    sys.exit(main())
