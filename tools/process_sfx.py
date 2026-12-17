"""Efek suara dasar (13 file) dan musik latar. Sumber CC0: assets-source/sfx-src. Musik: assets-source/jingle.

Pakai: python tools/process_sfx.py   (4 efek tambahan boost/level/smash dibuat oleh process_gameplay.py)
Hasil dipotong, dinormalkan, mono WAV 16-bit di public/audio/sfx/.
"""
import os
import shutil

import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = os.path.join(ROOT, "assets-source", "sfx-src", "kenney-interface", "x", "kenney-interface-sounds-master", "addons", "kenney_interface_sounds")
O = os.path.join(ROOT, "assets-source", "sfx-src", "oga-coinget", "x")
OUT = os.path.join(ROOT, "public", "audio", "sfx")
os.makedirs(OUT, exist_ok=True)

JOBS = {  # nama: (sumber, durasi maksimum detik)
    "sfx_coin": (os.path.join(O, "Coin01.aif"), 0.6),
    "sfx_coin_big": (os.path.join(K, "confirmation_004.wav"), 0.6),
    "sfx_jump": (os.path.join(K, "maximize_001.wav"), 0.3),
    "sfx_land": (os.path.join(K, "drop_001.wav"), 0.2),
    "sfx_lane": (os.path.join(K, "toggle_001.wav"), 0.2),
    "sfx_hit": (os.path.join(K, "error_001.wav"), 0.5),
    "sfx_life_lost": (os.path.join(K, "minimize_004.wav"), 0.7),
    "sfx_gameover": (os.path.join(O, "Downer01.aif"), 1.6),
    "sfx_detect": (os.path.join(K, "confirmation_003.wav"), 0.35),
    "sfx_countdown": (os.path.join(K, "tick_004.wav"), 0.2),
    "sfx_go": (os.path.join(K, "confirmation_001.wav"), 0.35),
    "sfx_highscore": (os.path.join(O, "Rise02.aif"), 1.6),
    "sfx_pause": (os.path.join(K, "close_001.wav"), 0.3),
}

for name, (path, mx) in JOBS.items():
    d, sr = sf.read(path)
    if d.ndim > 1:
        d = d.mean(axis=1)
    idx = np.where(abs(d) > 0.01 * abs(d).max())[0]
    d = d[idx[0]:][: int(mx * sr)]
    d = d / abs(d).max() * 0.8
    n = int(0.005 * sr); d[:n] *= np.linspace(0, 1, n)
    n = int(0.03 * sr); d[-n:] *= np.linspace(1, 0, n)
    sf.write(os.path.join(OUT, name + ".wav"), d.astype("float32"), sr, subtype="PCM_16")
    print(name, round(len(d) / sr, 2), "s")

shutil.copy(os.path.join(K, "LICENSE.txt"), os.path.join(OUT, "LICENSE-kenney-interface-sounds.txt"))
shutil.copy(os.path.join(ROOT, "assets-source", "jingle", "ALTERNATE GAMELAN LOKACITA - JINGLE FIX.mp3"),
            os.path.join(ROOT, "public", "audio", "music_gamelan.mp3"))
print("musik latar disalin")
