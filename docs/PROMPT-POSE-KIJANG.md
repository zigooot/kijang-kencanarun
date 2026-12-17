# Prompt Generate Pose Kijang Kalamarica

Untuk game KIJANG KENCANARUN. Kamera game ada di **belakang** kijang (gaya Temple Run), jadi pose permainan (01–06) dibuat dari **third-person view tepat di belakang dan sedikit di atas** kijang (kijang berlari menjauhi penonton, wajah tidak terlihat). Hanya pose 07–08 (UI) yang menghadap penonton.

## Cara pakai
1. Lampirkan gambar acuan `D:\PROJECT\ASSET LOKACITA\ASET LOKACITA VOL.3 FIX\KIJANG KALAMARICA\098e19c8-a764-4faf-ac19-02cf881ed438.png` di tiap pesan. **Acuan itu tampak samping**: prompt sudah meminta GPT meniru desainnya saja, bukan posenya.
2. Mulai dari pose 01. Setelah bagus, lampirkan hasilnya sebagai acuan tambahan untuk pose berikutnya.
3. Satu pose per pesan, dalam percakapan yang sama. Kanvas persegi 1:1.
4. Latar putih polos, lalu hapus jadi PNG transparan.
5. Simpan sebagai `kijang_<nama>.png` di `KIJANG KALAMARICA\POSE GAME\`.

## Sudut kamera (v2): third-person chase camera
Seperti Temple Run / Subway Surfers: kamera tepat di **belakang dan sedikit di atas** kijang, melihat punggung, pantat, kaki belakang, ekor, dan tanduk dari belakang. Kijang berlari lurus menjauhi penonton. Wajah tidak terlihat. Simetris, sedikit perspektif dari atas (kaki belakang lebih besar, kepala lebih jauh/kecil).

## Blok karakter dan kamera (sudah tertanam di tiap prompt di bawah)

| No | Nama file | Dipakai untuk |
|---|---|---|
| 01 | `kijang_run_a` | Lari, frame 1 |
| 02 | `kijang_run_b` | Lari, frame 2 (bergantian dengan 01) |
| 03 | `kijang_jump` | Lompat |
| 04 | `kijang_lean_left` | Geser ke lane kiri |
| 05 | `kijang_lean_right` | Geser ke lane kanan |
| 06 | `kijang_hit` | Tabrakan |
| 07 | `kijang_idle` | Layar tunggu (menghadap penonton, untuk UI) |
| 08 | `kijang_gameover` | Game over (menghadap penonton, untuk UI) |

## Prompt pose permainan (01–06)

Setiap prompt = BLOK KARAKTER + BLOK KAMERA + pose + BLOK AKHIR.

**BLOK KARAKTER**
```
Use the attached image ONLY as a design reference (it is a side view; do NOT copy its pose or angle). Character: golden festival deer mascot "Kijang Kalamarica", glossy sticker-style 2D illustration, thick dark navy outline, golden yellow body with cream underside and small crescent fur marks, long flowing hot-pink to orange to blue swirly ribbon-like tail, large ornate swirling golden-yellow antlers, green leaf and pink flower garlands on neck, shoulders and ankles, beaded pink-and-gold necklace, purple hooves. Clean cel shading with soft glossy highlights.
```

**BLOK KAMERA**
```
CAMERA: third-person chase-camera view like the endless-runner games Temple Run and Subway Surfers. The camera is directly BEHIND the deer and slightly ABOVE it, looking forward over its back. We see the deer's back, rump, hind legs, the tail and the backs of the antlers. The deer is moving straight AWAY from the viewer. The face is NOT visible. Centered and symmetrical, slight top-down perspective with foreshortening (hind legs closest and biggest, head and front legs further away and smaller). NOT a side view, NOT a front view.
```

**BLOK AKHIR**
```
Full body visible, all four legs visible. Isolated on a pure flat white background, no ground, no shadow, no text, no watermark. Square 1:1 canvas, character centered with about 8% margin.
```

### 01 — Lari A
```
POSE: mid-gallop, running straight away from the viewer. The left hind leg pushes off the ground behind the body, the right hind leg is lifted forward under the belly, front legs reaching ahead. Tail ribbons swishing to the right with motion curves, antlers swaying slightly.
```

### 02 — Lari B
```
POSE: mid-gallop, running straight away from the viewer, the OPPOSITE phase of the stride: the right hind leg pushes off behind, the left hind leg is lifted forward under the belly, body slightly higher. Tail ribbons swishing to the LEFT with motion curves, antlers swaying slightly. Same size and camera angle as the previous gallop frame.
```

### 03 — Lompat
```
POSE: leaping high into the air while still moving away from the viewer. Body arched upward, hind legs stretched out behind with the undersides of the hooves visible, front legs tucked forward. Tail ribbons and antlers flaring out dramatically, flower petals and small golden sparkles trailing behind. Floating in the air, no ground.
```

### 04 — Geser kiri
```
POSE: running away from the viewer while swerving sharply to the LEFT (screen left). The whole body is banked and leaning to the left, hind legs crossing slightly in a quick sidestep, tail ribbons swinging out to the right with motion curves.
```

### 05 — Geser kanan
```
POSE: running away from the viewer while swerving sharply to the RIGHT (screen right). The whole body is banked and leaning to the right, hind legs crossing slightly in a quick sidestep, tail ribbons swinging out to the left with motion curves.
```

### 06 — Tabrakan
```
POSE: the deer has just bumped into an obstacle ahead. Seen from behind, the body is jolted and tilted, hind legs kicked up, tail ribbons whipped upward, antlers shaking. Garland petals and leaves flying off, small cartoon star sparks and sweat drops flying around the head area. Funny and cute, not scary, no blood, no injury.
```

### 07 — Idle / layar tunggu (`kijang_idle`)
```
Golden festival deer mascot "Kijang Kalamarica", glossy sticker-style 2D illustration, thick dark navy outline, vibrant saturated colors (golden yellow body with cream belly and subtle crescent fur marks, hot pink to orange to blue flowing swirly ribbon-like tail, large ornate swirling golden-yellow antlers, green leaf and pink flower garlands, beaded pink-and-gold necklace, purple hooves, blue eyes). Same character design as the reference image. Isolated on a pure flat white background, no ground, no shadow, no text, no watermark. Square canvas, character centered with margin.
Pose: front three-quarter view facing the viewer, the deer stands proudly with one front hoof slightly raised, head high and chin up, big confident smile and a playful wink, antlers fully displayed. Tail ribbons curling gracefully behind and beside the body. Welcoming and charming, as a game title-screen mascot. Full body visible.
```

### 08 — Game over (`kijang_gameover`)
```
Golden festival deer mascot "Kijang Kalamarica", glossy sticker-style 2D illustration, thick dark navy outline, vibrant saturated colors (golden yellow body with cream belly and subtle crescent fur marks, hot pink to orange to blue flowing swirly ribbon-like tail, large ornate swirling golden-yellow antlers, green leaf and pink flower garlands, beaded pink-and-gold necklace, purple hooves, blue eyes). Same character design as the reference image. Isolated on a pure flat white background, no ground, no shadow, no text, no watermark. Square canvas, character centered with margin.
Pose: front three-quarter view facing the viewer, the deer is catching its breath after a long run: sitting/crouching on its haunches, head drooping slightly, tongue out, happy tired smile with sparkly half-closed eyes, a couple of sweat drops. Garlands a bit ruffled, tail ribbons draped on the ground to the side. Cute and humorous, still encouraging (not sad). Full body visible.
```

---

## Prompt tambahan (opsional)

### Efek kencana (aura emas, untuk power-up atau tabrakan beruntun)
```
Glowing golden aura and sparkle ring effect, soft yellow-orange radial burst with small four-point star sparkles and flower petals, glossy sticker style with thick navy outline, isolated on pure white background, no text.
```

### Koin (bila belum ada asset koin)
```
Set of game collectible coins in LOKACITA festival style: a round golden coin with an embossed batik-flower pattern and a monkey-crown emblem, thick dark navy outline, glossy highlights, plus a larger version as a pink-and-gold flower gem. Isolated on pure white background, 4 coins in a grid with equal spacing, no text.
```

## Catatan teknis untuk game
- Pose 01 dan 02 dipertukarkan tiap ±120 ms untuk animasi lari, ditambah bobbing/skala kecil lewat kode.
- Lompat memakai pose 03 selama di udara, ditambah rotasi kecil sesuai arah gerak.
- Sprite diperkecil dan dikonversi ke WebP sebelum dipakai (maks. ±512 px sisi panjang), jadi kanvas 2048 px hanya untuk arsip kualitas.
- Bila hasil generate tidak konsisten antar pose, urutan perbaikan: (a) tambah acuan pose 01 yang disukai, (b) pendekkan deskripsi pose, (c) kurangi detail garland.


---

## Tambahan: frame lari kijang yang lebih halus (opsional)

Animasi lari sekarang berupa crossfade kontinu antara `run1` dan `run2`, ditambah naik-turun dan miring kecil lewat kode. Bila ingin lebih mulus lagi, generate 2 frame perantara dengan prompt di bawah (pakai BLOK KARAKTER + BLOK KAMERA + BLOK AKHIR yang sama), simpan sebagai `run3.png` dan `run4.png` di `assets-source/kijang`, olah dengan `tools/process_kijang.py`, lalu tambahkan `'kijang/run3'`, `'kijang/run4'` ke daftar `RUN` di `src/game/render.ts` (urutan: run1, run3, run2, run4).

### 09 — Lari C (`run3`): fase melayang
```
POSE: mid-gallop, all four hooves off the ground. The body is stretched and slightly higher, front legs reaching far ahead, hind legs extended far behind with the undersides of the hooves visible, running straight away from the viewer. Tail ribbons streaming straight back and flowing upward, antlers steady. This is the airborne phase between the two stride poses.
```

### 10 — Lari D (`run4`): fase mengumpul
```
POSE: mid-gallop, all four legs gathered under the body, body slightly lower and compressed, running straight away from the viewer. Front legs tucked under the chest, hind legs tucked forward under the belly. Tail ribbons trailing behind in a smooth S-curve, antlers steady. This is the gathered phase between the two stride poses.
```

---

## Rahwana pengejar (sprite sementara -> sprite asli)

Saat ini Rahwana memakai sprite sementara dari `TOKOH UTAMA/RAHWANA.png` (tampak depan, 4 frame hasil olahan kode: `public/assets/characters/chaser_rahwana_1..4.webp`). Karena ia mengejar dari belakang kamera, versi aslinya sebaiknya **tampak belakang**, berlari menjauhi penonton, kostum sama dengan referensi. Generate 4 frame lari (A, B, C, D), simpan dengan nama yang sama setelah diolah (kanvas 560×640, kaki di y=600, tengah di x=280), tanpa mengubah kode.

**BLOK KARAKTER RAHWANA**
```
Use the attached image ONLY as a design reference (do NOT copy its pose or angle). Character: Rahwana, the demon king from the Ramayana, in the same glossy sticker-style 2D illustration as the golden deer mascot: thick dark navy outline, vibrant saturated colors, ornate red-and-gold crown with a tall pointed top, red face with a dark beard, bare muscular upper body with gold armbands and anklets, red and white batik short skirt with a gold belt, bare feet. Menacing but family-friendly cartoon villain, clean cel shading with soft glossy highlights.
```

**BLOK KAMERA**
```
CAMERA: third-person chase-camera view like the endless-runner games Temple Run and Subway Surfers. The camera is directly BEHIND the character and slightly ABOVE it. We see his back, the back of the crown, shoulders and heels. He is running straight AWAY from the viewer with big strides, leaning forward, arms pumping. The face is NOT visible. Centered and symmetrical, slight top-down perspective.
```

Poses (tempel setelah blok karakter dan kamera, lalu BLOK AKHIR dari bagian kijang di atas):
- **A**: `POSE: right leg pushing off behind, left knee driving forward, left arm forward, right arm back.`
- **B**: `POSE: both feet off the ground, body stretched forward in mid-air, arms swinging past each other.`
- **C**: `POSE: left leg pushing off behind, right knee driving forward, right arm forward, left arm back.`
- **D**: `POSE: gathered mid-stride, both knees bent under the body, arms bent at the sides, body slightly lower.`
