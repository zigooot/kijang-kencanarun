# KIJANG KENCANARUN

Game web endless runner **LOKACITA Vol.3** (sendratari Ramayana): pemain menjadi Kijang Kalamarica yang berlari di jalan hutan, mengumpulkan bunga, menghindari rintangan, dan dikejar Rahwana. Dikendalikan **gerakan kepala lewat webcam** (geser = pindah jalur, angkat kepala/alis = lompat, angguk atau jempol = mulai). Dirancang untuk booth event: TV 43" landscape, pemain berdiri 2 m dari layar.

Dokumen: [PRD](docs/PRD.md) · [Panduan UI](docs/DESIGN.md) (hanya untuk tampilan) · [SFX](docs/SFX.md) · [Prompt pose](docs/PROMPT-POSE-KIJANG.md) · [Kredit](CREDITS.md)

## Menjalankan

```bash
npm install
npm run setup:mediapipe     # sekali saja: salin wasm + unduh model wajah/tangan (perlu internet sekali)
npm run dev                 # http://127.0.0.1:5173/
```

| Halaman | Fungsi |
|---|---|
| `/` | Game (klik **Aktifkan kamera**, lalu angguk atau acungkan jempol) |
| `/face-lab.html?debug` | Uji dan setel kontrol wajah (ambang tersimpan dan dipakai game) |
| `/ui-gallery.html` | Semua layar UI tanpa kamera |

Parameter URL game: `?nocam` tanpa kamera (keyboard: Enter mulai, panah/A/D lane, Spasi lompat, M bisu) · `?auto` muat otomatis · `?cpu=1` deteksi di CPU · `?crownScale=1.2&crownLift=0.07&crownXOff=0` setel mahkota · `?nophoto` matikan foto papan skor · uji: `?level=6 &boost &hurt &god &fakehead`.

Operator: **Ctrl+Shift+Delete** menghapus papan skor beserta semua foto pemain (foto hanya tersimpan di perangkat ini).

Pemeriksaan: `npm run check` (typecheck + 63 tes) · `npm run build` (hasil di `dist/`, buka lewat `localhost` agar kamera diizinkan).

## Struktur

```
assets-source/     SEMUA aset sumber (asli, tidak diubah): kijang, lokacita-vol3, logo-extra,
                   aset-tambahan (mahkota, frame webcam), jingle (musik), sfx-src (efek suara CC0)
public/            aset runtime hasil olahan (WebP, WAV, model) yang dimuat game
tools/             skrip: pengolah aset (python), uji (node), setup MediaPipe
src/
  main.ts          kontroler game (alur, input, audio, HUD)
  game/            sim (aturan game), render (kanvas), forest (tekstur jalan), scoreboard, audio
  input/           mapper (gerak -> aksi), face-tracker (MediaPipe), crown (filter mahkota), preview
  ui/              layar UI (ui.ts + ui.css), galeri
  facelab/         halaman uji kontrol wajah
docs/              PRD, panduan UI, catatan SFX, prompt pembuatan sprite
```

## Aset

`public/assets` dan `public/audio` dibangun dari `assets-source/` dan sudah ikut di repo, jadi game langsung jalan. Untuk membangun ulang setelah mengganti aset sumber (perlu Python dengan `pillow numpy scipy soundfile`):

```bash
npm run assets      # kijang -> dunia -> mahkota/frame -> pengejar+boost -> suara
```

Mengganti sprite Rahwana pengejar (sementara): taruh frame asli sebagai `public/assets/characters/chaser_rahwana_1..4.webp` (kanvas 560x640, kaki di y=600). Frame lari kijang tambahan: lihat docs/PROMPT-POSE-KIJANG.md.

Model MediaPipe (`public/models`) ikut di repo agar booth bisa jalan offline; `public/wasm` dibuat oleh `npm run setup:mediapipe`.

Aset asli lain yang **tidak** disalin ke sini (tidak dipakai game): video videotron, logo acara, dan koleksi LOGO ASET di `D:\PROJECT\ASSET LOKACITA`.
