# PRD — KIJANG KENCANARUN

Game endless runner berbasis web, dikontrol dengan gerakan kepala lewat webcam.
Bagian dari seri LOKACITA (Vol.3, sendratari Ramayana).

| | |
|---|---|
| Versi dokumen | 1.0 (draft, keputusan pemilik sudah dimasukkan) |
| Tanggal | 2026-12-17 |
| Platform | Web, desktop browser, untuk **booth event** (layar besar + webcam). Mobile tidak termasuk |
| Referensi | Temple Run, Subway Surfers |
| Folder project | `D:\PROJECT\CODING\LOKACITA GAMES\KIJANG-KENCANARUN` |
| Folder asset | `D:\PROJECT\ASSET LOKACITA` |

Tanda **[ASUMSI]** = keputusan saya yang belum dikonfirmasi, silakan koreksi.

---

## 1. Ringkasan

Pemain menjadi **Kijang Kencana (Kalamarica)**, kijang emas jelmaan Marica dalam kisah Ramayana, yang berlari tanpa henti melewati hutan penuh bunga. Pemain menggeser kepala ke kiri/kanan dan melompat untuk **mengumpulkan koin** dan **menghindari rintangan**. Wajah dipakai **hanya untuk geser dan lompat**. Game dimulai dengan **anggukan kepala atau jempol**, tanpa keyboard atau sentuhan.

Tujuan produk: game promosi LOKACITA Vol.3 yang menarik dan cepat dimainkan di booth event, dengan pengunjung bergantian tanpa perlu menyentuh perangkat.

## 2. Tujuan dan Non-Tujuan

**Tujuan**
1. Runner 3 lane yang terasa seru, bisa dimulai pengunjung baru dalam < 30 detik tanpa instruksi panjang.
2. Kontrol wajah (geser dan lompat) yang responsif dan tidak melelahkan.
3. Visual memakai asset LOKACITA apa adanya, sehingga identitas brand kuat.
4. Berjalan lancar dan stabil seharian di PC/laptop booth, tanpa internet.

**Non-tujuan (v1)**
- Multiplayer, akun/login, backend, toko in-app, versi mobile.
- Aksi merunduk/slide (dibuang dari scope).
- Kontrol selain geser dan lompat lewat wajah.
- Pengenalan identitas (mengenali siapa orangnya). Yang dipakai hanya *face tracking*: posisi dan gerak wajah.


## 3. Target Pengguna

| Segmen | Konteks | Kebutuhan |
|---|---|---|
| Pengunjung booth LOKACITA (utama) | Layar besar + webcam, banyak orang bergantian, sesi singkat | Langsung main, tanpa setup, tanpa menyentuh perangkat, aman untuk ramai |
| Anak-anak/keluarga | Main bergantian, sering didampingi | Mudah, tidak terlalu cepat game over |

## 4. Konsep Gameplay

### 4.1 Core loop
Anggukan/jempol untuk mulai → lari otomatis → geser lane → lompat → kumpulkan koin → hindari rintangan → kecepatan naik → nyawa habis → skor → kembali ke layar tunggu pemain berikutnya.

### 4.2 Perspektif dan dunia
- Kamera di belakang kijang, jalur memanjang ke arah layar (gaya Temple Run/Subway Surfers).
- **3 lane saja** (3 way): kiri / tengah / kanan. Tidak ada jalur lain atau percabangan.
- Jalur tak berujung dibuat dari potongan (*chunk*) yang disusun acak secara prosedural.
- Latar: hutan berbunga, langit senja, awan, gerbang festival (dari folder ASET AMBIENCE).

### 4.3 Aksi pemain

| Aksi | Efek | Kontrol |
|---|---|---|
| Pindah lane | Geser kiri/kanan | **Wajah**: kepala/hidung bergeser ke kiri/kanan dari titik netral |
| Lompat | Melewati rintangan rendah | **Wajah**: kepala naik cepat atau alis diangkat |
| Mulai / main lagi | Dari layar tunggu atau game over | **Anggukan kepala** atau **jempol (thumbs up)** ke kamera |

Wajah **tidak** dipakai untuk hal lain (tidak ada runduk, tidak ada buka mulut). Anggukan dan jempol hanya dibaca di layar menu, pause, dan game over, tidak saat permainan berjalan, sehingga tidak bentrok dengan lompat.

Keyboard (panah kiri/kanan, spasi/atas untuk lompat, Enter untuk mulai) hanya sebagai cadangan operator booth dan untuk debugging, tidak ditampilkan ke pemain.

### 4.4 Koin
- **Koin emas**: +10 poin, tersusun berbaris di lane (garis lurus, busur lompat, zig-zag).
- **Koin besar (permata/bunga)**: +50, jarang muncul.
- Efek: suara gemerincing gamelan pendek, partikel kecil, angka skor naik.
- **Magnet** (power-up v1.1): menarik koin sekitar selama 6 detik.

### 4.5 Rintangan

| Tipe | Cara menghindar | Contoh visual [ASUMSI] |
|---|---|---|
| Rendah | Lompat | Batu besar, semak berbunga (dari ambience) |
| Penuh satu lane | Pindah lane | Karakter musuh berdiri menghalangi (Rahwana, Trijata, Sarpakenaka, dll.) |
| Bergerak | Pindah lane | Karakter sampingan yang melintang (monyet, Hanoman) |

Aturan generator: tidak pernah menutup ketiga lane sekaligus dengan rintangan yang tidak bisa dilompati; selalu ada minimal satu lane aman atau semua rintangan di baris itu bisa dilompati. Tidak ada rintangan atas. Pola dirancang bertahap dari mudah ke sulit.

### 4.6 Nyawa, skor, kesulitan
- **Nyawa**: **2**. Tabrakan = kehilangan 1 nyawa + efek kedip kebal 1,5 detik. Nyawa habis = game over. Tidak ada batas waktu per pemain; kecepatan dibatasi maksimum agar pemain mahir tidak bermain tanpa akhir secara tidak terkendali, dan sesi berakhir lewat nyawa.
- **Papan skor** lokal: lihat F12 dan bagian 10.
- **Skor** = jarak tempuh (1 poin per meter) + nilai koin. Skor tertinggi disimpan di `localStorage`.
- **Kesulitan**: kecepatan naik bertahap tiap 200 m hingga batas maksimum; kepadatan rintangan ikut naik.
- **Fase/zona** (v1.1): tiap ±1000 m ganti latar (hutan, senja, pantai/Alengka) memakai asset ambience berbeda.

### 4.7 Alur cerita ringan [ASUMSI]
Kalamarica berlari memikat Rama dan Laksmana menjauh dari Shinta. Tidak ada dialog panjang: hanya intro 1 layar, dan kartu karakter saat game over ("Kamu berhasil lari sejauh X meter"). Detail cerita bisa disesuaikan tim kreatif.

---

## 5. Kontrol Webcam (Face Tracking)

### 5.1 Pilihan teknologi
**MediaPipe Face Landmarker** (`@mediapipe/tasks-vision`), berjalan di browser lewat WASM/WebGL, 100% lokal. Menghasilkan 468 landmark wajah + blendshape (mulut, alis) + matriks pose kepala.

Alternatif yang dipertimbangkan: face-api.js (tidak lagi aktif dikembangkan), TensorFlow.js face-landmarks-detection (lebih berat). MediaPipe dipilih karena paling ringan dan akurat untuk head pose.

### 5.2 Pemetaan sinyal ke aksi
**Saat bermain (hanya dua aksi):**
- **Geser lane**: x landmark hidung (dinormalisasi 0–1, dicerminkan) dibanding titik netral hasil kalibrasi. Dibagi 3 zona: kiri < −T, tengah, kanan > +T. Yaw/roll kepala sebagai sinyal cadangan.
- **Lompat**: kecepatan vertikal hidung/dahi naik melewati ambang, atau blendshape `browInnerUp` tinggi.

**Saat menu / pause / game over (isyarat mulai):**
- **Anggukan**: pitch kepala turun lalu naik kembali (±12–15°) dalam < 1 detik. Kedua arah harus terjadi supaya tidak terpicu oleh gerak biasa.
- **Jempol**: MediaPipe **Gesture Recognizer** (`Thumb_Up`) bertahan ≥ 0,5 detik. Model tangan dimuat bersama model wajah, dan hanya aktif di layar non-permainan agar hemat CPU.
- Salah satu dari keduanya cukup. Layar menampilkan ikon anggukan dan jempol sebagai petunjuk.
- Setelah terpicu: hitung mundur 3-2-1, input lompat/geser diabaikan sampai hitungan selesai.

### 5.3 Kalibrasi (wajib, ±3 detik)
1. Minta izin kamera.
2. Tampilkan pratinjau wajah dengan bingkai panduan: "Tatap layar, wajah di tengah".
3. Rekam titik netral (rata-rata 1 detik).
4. Uji singkat: "Geser kepala ke kiri… kanan… angkat kepala untuk lompat" dengan indikator hijau saat terdeteksi. Ambang disesuaikan dari jangkauan gerak pemain.
5. Untuk booth: kalibrasi dibuat **otomatis dan cepat** tiap pemain baru (cukup 1 detik menatap layar setelah anggukan/jempol), tanpa tombol. Titik netral diambil ulang di awal tiap sesi.

### 5.4 Kualitas kontrol
- Smoothing (filter EMA/One Euro) agar tidak bergetar, dengan hysteresis antar-lane agar tidak "bolak-balik".
- Latensi target: **< 100 ms** dari gerak wajah ke respons karakter.
- Deteksi dijalankan di loop terpisah dari render (±30 fps), idealnya di Web Worker atau `requestVideoFrameCallback`.
- Bila wajah hilang > 1 detik: game otomatis **pause**, tampilkan "Wajah tidak terlihat". Lanjut saat wajah kembali terdeteksi.
- Pratinjau webcam kecil **di tengah atas layar** (lihat 10) dengan titik hidung dan 3 zona lane, supaya pemain paham posisinya (bisa dimatikan oleh operator).

### 5.6 Kondisi booth: TV 43", jarak berdiri 2 m
- TV 43" landscape 16:9 ≈ 95 × 54 cm. Dari 2 m, layar hanya menempati sudut pandang ±26°, jadi **semua teks dan ikon harus besar** (lihat 10).
- Wajah di jarak 2 m tampak kecil di kamera. Dengan webcam sudut lebar (±70°) dan video 640×480, lebar wajah hanya ±35–40 px, terlalu kecil untuk landmark yang stabil, apalagi jempol. Keputusan teknis:
  - Tangkap video **minimal 1280×720, idealnya 1920×1080**, dan pakai webcam dengan sudut pandang sempit (≈ 60–78°) atau autofocus yang baik, dipasang di tengah atas TV setinggi mata/dada pemain.
  - Ukuran wajah dijaga ≥ 80 px. Supaya tidak berat di PC Ryzen 5/8 GB: tangkap 1280×720, cari wajah di frame penuh hanya saat wajah belum terkunci, lalu **potong area sekitar wajah (ROI ±2× lebar wajah)** dan kirim potongan itu ke model. Wajah tetap detail tanpa memproses 1080p penuh tiap frame. Uji awal di fase 1 untuk menentukan resolusi minimum yang cukup.
  - Tandai **titik berdiri** di lantai (garis/stiker 2 m dari TV) dan beri petunjuk "mundur/maju" bila wajah terlalu kecil atau terlalu besar.
- Ambang geser dihitung dari kalibrasi per pemain dan dinormalisasi terhadap lebar wajah, jadi tidak bergantung pada jarak pasti atau tinggi badan.
- Zona mati di tengah dibuat lebar agar pemain tidak perlu menggeser badan, cukup memiringkan/menggeser kepala sekitar 10–15 cm.
- Satu pemain: bila ada beberapa wajah (keramaian booth), ikuti wajah terbesar/terdekat dan abaikan yang lain. Pada layar tunggu, wajah/jempol siapa pun yang pertama terdeteksi jelas memulai sesi.

### 5.5 Privasi
- Video diproses lokal di browser, **tidak diunggah dan tidak direkam**. Satu-satunya data gambar yang disimpan adalah **foto pemain di papan skor** (satu potret kecil per entri, lihat F12), hanya di perangkat booth. Pasang tanda di booth: "Foto diambil saat permainan berakhir untuk papan skor dan hanya disimpan di perangkat ini."
- Tampilkan pernyataan singkat sebelum meminta izin kamera.
- Bila izin ditolak atau kamera tidak ada: tampilkan pesan untuk operator dan pakai mode keyboard cadangan.
- Catatan teknis: akses kamera hanya jalan di **HTTPS atau localhost**.

---

## 6. Kebutuhan Fungsional

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F1 | Layar tunggu/menu: judul, petunjuk anggukan atau jempol, skor tertinggi hari ini | Must |
| F2 | Izin kamera + kalibrasi otomatis per pemain + pratinjau | Must |
| F3 | Runner 3 lane dengan lari otomatis | Must |
| F4 | Kontrol wajah: geser kiri/kanan dan lompat | Must |
| F4b | Isyarat mulai: anggukan atau jempol (Gesture Recognizer) | Must |
| F5 | Koin (emas + besar) dan penghitung skor | Must |
| F6 | Rintangan (rendah, tinggi, penuh lane) + tabrakan | Must |
| F7 | 2 nyawa, game over, skor akhir, main lagi | Must |
| F8 | Generator jalur prosedural dengan kesulitan naik | Must |
| F9 | Kontrol keyboard cadangan untuk operator | Must |
| F10 | Musik latar (gamelan) + efek suara (daftar di [SFX.md](SFX.md)), kontrol volume untuk operator | Must |
| F11 | Pause otomatis saat wajah hilang; bila hilang > 8 detik kembali ke layar tunggu (pemain sudah pergi) | Must |
| F12 | **Papan skor** lokal di PC booth: top 10, tampil di layar tunggu dan game over. Tanpa input nama (tidak ada keyboard); tiap entri menampilkan **foto pemain** (potret wajah bermahkota, diambil saat game berakhir) + skor + jumlah bunga; bila kamera/wajah tidak tersedia atau `?nophoto`, dipakai avatar maskot LOKACITA acak. Foto hanya di `localStorage` perangkat ini, tidak pernah diunggah. Operator menghapus semua skor dan foto dengan **Ctrl+Shift+Delete** | Must |
| F13 | Rintangan bergerak, power-up magnet | Should |
| F14 | Ganti zona latar tiap jarak tertentu | Should |
| F15 | Kartu skor untuk difoto/dicetak (tanpa unggah ke internet) | Could |
| F16 | **Mode booth**: layar penuh, auto-reset ke layar tunggu setelah game over (±10 detik) atau idle, mode *attract* (demo/animasi) saat tidak ada pemain, menu operator tersembunyi (kalibrasi kamera, mute, reset skor) | Must |
| F17 | Leaderboard online, versi mobile, aksi merunduk | Won't (v1) |

## 7. Kebutuhan Non-Fungsional

| Aspek | Target |
|---|---|
| Perangkat | PC booth: **AMD Ryzen 5, RAM 8 GB**, webcam USB. Anggaran: pemakaian RAM browser < 1,5 GB, CPU rata-rata < 70% |
| Frame rate | Render 60 fps (minimal 45); deteksi wajah ±30 fps; turun otomatis ke kualitas rendah bila FPS < 45 (kurangi partikel, resolusi render 1.0 → 0.75, dekor lebih sedikit) |
| Bahasa UI | Bahasa Indonesia saja |
| Latensi kontrol | < 100 ms |
| Ukuran muat awal | < 15 MB (di luar musik yang di-*stream*); layar loading dengan progress |
| Browser | Chrome/Edge versi terbaru pada PC/laptop booth (utama) |
| Layar | **TV 43" landscape 16:9**, 1920×1080, mode layar penuh, jarak pandang 2 m |
| Offline | **Wajib jalan tanpa internet**: semua model MediaPipe (wajah + tangan), asset, dan audio disimpan lokal. Internet di venue tidak bisa diandalkan |
| Aksesibilitas | Opsi sensitivitas, hindari efek berkedip cepat, teks besar terbaca dari jarak 2–3 m |

---

## 8. Arsitektur Teknis (usulan)

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Bahasa/build | TypeScript + Vite | Cepat, hasil statis mudah di-host |
| Render | **Three.js**, karakter dan rintangan sebagai sprite *billboard* di dunia 3D | Perspektif jalur sungguhan ala Temple Run, tetap memakai asset 2D |
| Face tracking | MediaPipe Face Landmarker | Lihat 5.1 |
| Audio | Web Audio API / Howler.js | Musik loop + SFX |
| State | Modul sederhana (state machine: Loading → Menu → Kalibrasi → Main → Pause → GameOver) | Cukup untuk skala ini |
| Penyimpanan | `localStorage` | Tanpa backend |
| Distribusi | Build statis, dibuka dari `localhost` di PC booth (kamera boleh di localhost tanpa HTTPS). Hosting online opsional | Cocok untuk offline |

Alternatif render: Canvas 2D/PixiJS dengan efek pseudo-3D (skala + posisi sesuai kedalaman). Lebih ringan tapi perspektif kurang meyakinkan. Saran: mulai Three.js, turun ke Pixi bila performa tidak cukup.

### Struktur folder yang diusulkan
```
KIJANG-KENCANARUN/
├─ PRD.md
├─ index.html
├─ package.json / vite.config.ts
├─ public/
│  ├─ assets/        (hasil optimasi dari ASSET LOKACITA, WebP/atlas)
│  ├─ audio/
│  └─ models/        (face_landmarker.task, wasm MediaPipe)
└─ src/
   ├─ main.ts
   ├─ game/          (state, loop, player, world, spawner, collision, score)
   ├─ input/         (face-tracker, calibration, keyboard, mapper)
   ├─ render/        (scene, sprites, parallax, effects)
   ├─ audio/
   └─ ui/            (menu, hud, kalibrasi, game over)
```

---

## 9. Pemetaan Asset (dari `D:\PROJECT\ASSET LOKACITA`)

| Kebutuhan game | Sumber asset | Catatan |
|---|---|---|
| Karakter pemain | **Akan digenerate** per pose, mengacu pada desain di `KIJANG KALAMARICA\` dan `TOKOH UTAMA\KALAMARICA.png` | Prompt per pose ada di [PROMPT-POSE-KIJANG.md](PROMPT-POSE-KIJANG.md). Sudut pandang dari belakang agar cocok dengan kamera ala Temple Run |
| Kartu karakter game over | `TOKOH UTAMA\` (Rama, Shinta, Hanuman, Rahwana, Marica, Kalamarica, Sarpakenaka, Trijata) | Juga untuk rintangan karakter dan layar intro |
| Rintangan karakter / dekor | `KARAKTER SAMPINGAN\` (11 monyet), `HANOMAN\` (7 pose) | Monyet lucu bisa jadi rintangan bergerak/dekor pinggir jalan |
| Latar, tanaman, batu | `ASET AMBIENCE\` (semak, bunga, batu, awan, gerbang) | Tanaman jadi dekor kiri-kanan dan rintangan rendah; awan untuk langit |
| Logo & menu | `ASET LOKACITA VOL.3 FIX\LOGO\`, `LOGO ASET\` (maskot, logo Vol.3) | Judul, loading, tombol |
| Musik | `ASET JINGLE\` (3 mp3: Gamelan, Brazilian Parade, New Orleans Mardi Gras) | Musik latar; Gamelan sebagai utama, lainnya per zona/tingkat |
| Intro/outro | `VIDEOTRON\` (mp4 transformasi emas, KALAMARICA KIJANG.png) | Opsional sebagai sinematik pembuka. File besar, jangan dimuat saat awal |

**Pekerjaan asset yang harus dilakukan**
- Kebanyakan PNG berukuran 1–3 MB dengan latar transparan dan resolusi tinggi. Perlu **diperkecil (maks. ±512 px sisi panjang untuk sprite) dan dikonversi ke WebP/atlas** agar muat awal < 15 MB.
- Beberapa file ambience adalah **sheet berisi banyak objek**. Perlu dipotong jadi sprite satuan.
- Asset yang ada adalah ilustrasi statis, bukan animasi. Animasi lari dibuat dengan **transformasi kode**: bobbing, squash & stretch, rotasi kecil, pergantian antar-pose yang tersedia, partikel debu bunga. Ini menjaga asset asli tetap utuh.
- Perlu keputusan: pose mana dari 7 gambar kijang yang dipakai untuk lari, lompat, dan tabrakan (lihat pertanyaan terbuka).
- Efek suara (koin, lompat, tabrakan, klik) **belum ada** di folder. Sumber CC0 dan daftar kebutuhan ada di [SFX.md](SFX.md).

---

## 10. Layar dan Alur UI

1. **Loading**: logo LOKACITA + progress.
2. **Layar tunggu (attract)**: judul KIJANG KENCANARUN, animasi kijang lari, skor tertinggi hari ini, ikon besar "Angguk atau acungkan jempol untuk mulai". Tanpa tombol.
3. **Kalibrasi singkat**: bingkai wajah "Tatap layar" ±1 detik, lihat 5.3.
4. **Hitung mundur** 3-2-1.
5. **HUD** (TV landscape, dibaca dari 2 m, semua teks Bahasa Indonesia):
   - **Tengah atas**: pratinjau webcam (±18–20% lebar layar, bingkai bulat/bersudut dengan outline tebal) berisi wajah pemain, titik hidung, dan 3 penanda zona kiri/tengah/kanan di bawahnya. Posisi tetap di tengah atas dan tidak boleh tertutup elemen lain.
   - **Kiri atas**: skor dan jarak. **Kanan atas**: nyawa dan jumlah koin.
   - Ukuran teks minimal 56 px untuk angka HUD dan 96 px untuk petunjuk utama pada 1080p (±3% dan ±5% tinggi layar). Kontras tinggi dengan outline gelap.
   - Pratinjau dibuat semi-transparan dan sedikit mengecil saat game berjalan agar tidak menutupi jalur di tengah.
6. **Pause otomatis** (wajah hilang): "Wajah tidak terlihat", lanjut otomatis saat wajah kembali.
7. **Game over**: skor, koin, jarak, kartu karakter, "Angguk/jempol untuk main lagi", hitung mundur kembali ke layar tunggu.

Gaya visual: mengikuti palet cerah LOKACITA (kuning emas, pink, biru, hijau, outline tebal gelap) seperti pada asset. Font tebal, ceria, mudah dibaca dari jauh.

---

## 11. Metrik Keberhasilan

| Metrik | Target |
|---|---|
| Isyarat mulai (anggukan/jempol) terbaca di percobaan pertama | ≥ 85% pemain |
| Waktu dari pengunjung berdiri di depan layar ke mulai main | < 15 detik |
| Rata-rata durasi sesi | ≥ 90 detik |
| Pemain main lagi setelah game over | ≥ 40% |
| FPS rata-rata di laptop target | ≥ 55 |
| Kontrol terasa "akurat" (uji coba 10 orang, skala 1–5) | ≥ 4 |

## 12. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Cahaya buruk / wajah tak terdeteksi (booth gelap, backlight) | Kontrol tidak jalan | Indikator kualitas deteksi, saran pencahayaan, fallback keyboard |
| Kontrol wajah melelahkan atau tak presisi | Frustrasi | Zona mati (*dead zone*), smoothing, kecepatan awal rendah, gerakan kecil sudah cukup |
| Latensi tinggi di perangkat lemah | Game terasa lambat | Turunkan resolusi input kamera (mis. 640×480), deteksi di worker, model tangan hanya aktif di layar non-permainan |
| Anggukan tidak terbaca / jempol tidak terlihat kamera | Pemain bingung tidak bisa mulai | Dua isyarat alternatif, ikon petunjuk jelas, umpan balik visual saat terdeteksi sebagian, tombol keyboard operator |
| Wajah/tangan terlalu kecil di kamera pada jarak 2 m | Gerak dan jempol tidak terbaca | Kamera ≥ 720p (ideal 1080p), sudut sempit, titik berdiri ditandai, petunjuk maju/mundur, uji di fase 1 |
| Pemain berkacamata, berhijab, masker | Akurasi turun | Uji dengan beragam wajah; landmark hidung/dahi lebih stabil dari mata |
| Beberapa wajah di frame (keramaian booth) | Kontrol berpindah | Kunci pada wajah terbesar, abaikan latar belakang, posisikan kamera dan penanda berdiri |
| Game berjalan seharian di booth | Memori bocor, kamera berhenti | Uji soak 8 jam, deteksi stream kamera putus dan sambung ulang otomatis |
| Asset terlalu berat | Muat lambat | Optimasi WebP/atlas, lazy-load, kompresi audio |
| Pengunjung khawatir privasi kamera | Pemain enggan | Tanda di booth "kamera hanya untuk kontrol, tidak direkam", tidak ada unggahan |
| Asset sheet ambience perlu dipotong manual | Jadwal | Alokasikan waktu di fase 0 |
| Ukuran model MediaPipe + WASM | Muat awal | Simpan lokal, cache, muat paralel saat menu |

## 13. Rencana Pengerjaan

| Fase | Isi | Hasil |
|---|---|---|
| 0. Persiapan | Inisialisasi project Vite+TS, optimasi dan pemotongan asset, atlas, daftar pose | Project berjalan, asset siap |
| 1. Prototipe kontrol | MediaPipe + kalibrasi + pemetaan gerak, demo kotak yang bergerak | Uji kenyamanan kontrol lebih awal |
| 2. Runner inti | Jalur 3 lane, kijang, lari/lompat, kamera, dekor parallax | Bisa dimainkan pakai keyboard |
| 3. Koin & rintangan | Spawner prosedural, tabrakan, skor, nyawa, game over | Loop game lengkap |
| 4. Integrasi kontrol wajah | Sambungkan geser/lompat ke game, isyarat mulai (anggukan + jempol), pause saat wajah hilang | Playable penuh dengan webcam |
| 5. Mode booth & polish | Layar tunggu, auto-reset, menu operator, audio, efek, HUD, tuning kesulitan, performa | Kandidat rilis |
| 6. Uji & rilis | Uji 10+ orang di kondisi cahaya booth, uji 8 jam, perbaikan, paket build offline | Build siap pasang di PC booth |

Fase 1 sengaja didahulukan karena keandalan kontrol wajah dan isyarat mulai adalah risiko terbesar proyek.

## 14. Keputusan dan Pertanyaan Terbuka

**Sudah diputuskan (pemilik)**
1. Pemain adalah si Kijang Kalamarica.
2. Dipakai di booth event, tanpa versi mobile.
3. Wajah hanya untuk geser dan lompat. Jalan hanya 3 way.
4. Mulai game hanya dengan anggukan kepala atau jempol.
5. Layar TV 43" landscape, pemain berdiri 2 m dari TV.
6. Rintangan: benda alam **dan** karakter Ramayana.
7. Pratinjau wajah ditampilkan di tengah atas layar.
8. Pose kijang akan digenerate; prompt di [PROMPT-POSE-KIJANG.md](PROMPT-POSE-KIJANG.md).

**Diputuskan (putaran 4)**
9. Webcam USB; PC Ryzen 5, RAM 8 GB.
10. Efek suara dicarikan (lihat [SFX.md](SFX.md)).
11. 2 nyawa. Tidak ada batas waktu per pemain.
12. Ada papan skor (lokal, tanpa input nama).
13. UI berbahasa Indonesia.

**Diputuskan (putaran 5)**
14. Webcam USB **sudut lebar (wide)**. Dampaknya: wajah dan tangan lebih kecil di frame pada jarak 2 m, jadi pemotongan ROI di sekitar wajah (5.6) wajib, dan kamera dipasang rendah/dekat agar pemain mengisi frame. Bila uji fase 1 menunjukkan jempol tidak terbaca, siapkan opsi crop digital 1,5–2× dari video 1080p atau ganti webcam sudut sempit.
15. Grafis bawaan (iGPU). Anggaran render: partikel dan efek post-process dibatasi, tanpa bayangan dinamis, tekstur sprite ≤ 512 px, jumlah objek di layar dibatasi, kualitas turun otomatis bila FPS < 45.
16. Papan skor memakai avatar karakter acak sebagai pengganti nama. **(Diganti 2026-12-18: foto pemain; avatar hanya cadangan.)**
17. Efek suara: paket CC0 sudah diunduh dan dipetakan (lihat [SFX.md](SFX.md), [CREDITS.md](../CREDITS.md)).

**Masih terbuka**
1. **Jarak/tinggi pemasangan webcam** dan lebar sudutnya (mis. 90° atau 120°). Menentukan seberapa besar wajah pemain di frame; akan diukur saat uji fase 1.
2. **Audio**: apakah ada speaker/soundbar di booth atau hanya speaker TV? (menentukan level volume dan mixing musik vs efek)

---

## 14b. Status pengerjaan (2026-12-17)

**Keputusan produk tidak berubah** (input wajah, 2 nyawa, papan skor lokal, judul KIJANG KENCANARUN, booth TV 43"). [DESIGN.md](DESIGN.md) dipakai **hanya untuk tampilan UI** (warna, tipografi, panel, tombol, layar). Bagian DESIGN.md yang bertentangan dengan keputusan di atas diabaikan: input keyboard/sentuh/swipe sebagai kontrol utama, tombol layar, sekali tabrak selesai, tanpa papan skor, judul "KALAMARICA RUN".

| Fase | Status |
|---|---|
| 0. Persiapan | Selesai. Aset kijang (8 pose), aset dunia (56 file ±4 MB), SFX CC0 (13 file), musik gamelan ada di `public/` |
| 1. Prototipe kontrol | Selesai secara kode (`face-lab.html`, `npm run dev`). **Belum diuji dengan wajah asli di jarak 2 m** |
| 2. Runner inti | Selesai secara kode: `index.html`. Simulasi 3 lane, lompat, bunga, rintangan (rendah, penghadang karakter, monyet melintas), 2 nyawa dengan kebal 1,5 s, kecepatan naik, renderer perspektif, audio |
| 5. UI | UI sesuai DESIGN.md: judul, cara main, papan skor, hitung mundur, HUD, wajah hilang, hasil, muat/galat. Galeri semua layar: `ui-gallery.html` |
| 3–4, 6 | Sebagian: koneksi wajah → game sudah tersambung (geser, lompat, angguk/jempol, pause) tapi belum diuji kamera asli; uji 8 jam, tuning kesulitan, dan perangkat booth belum |

**Revisi tampilan (2026-12-18)**, uji kontrol wajah dinyatakan aman oleh pemilik:
- **Filter mahkota:** mahkota emas (`assets-source/aset-tambahan/mahkota.jpeg`, dipotong jadi PNG transparan) dipasang di pratinjau webcam dan mengikuti kepala: titik pasang di area rambut (di atas ubun-ubun, landmark 10), lebar 1,2× lebar wajah, ikut miring (roll) dan jarak. Posisi dihaluskan. Penyetelan: parameter URL `?crownScale=1.2&crownLift=0.07&crownXOff=0` atau `localStorage['kk-crown']`.
- **Frame webcam:** pratinjau dibungkus bingkai awan biru (`assets-source/aset-tambahan/webcam.jpeg`), video hanya tampil di dalam bukaan bingkai, di tengah atas layar. Pratinjau disembunyikan (transisi halus) di layar Cara Main, Papan Skor, dan Hasil karena panelnya memakai area tengah atas.
- **Jalan hutan:** jalan tanah berkelok dengan akar, kerikil, daun gugur, alur pemisah lane, rumput dan bunga liar di tepi, bintik cahaya; hamparan rumput selebar layar, barisan pohon di cakrawala (tengah dibiarkan terbuka untuk matahari terbit), kabut tipis, sulur kanopi di atas, dan vignette. Tekstur digambar lewat kode (tanpa file), dipetakan per baris dengan perspektif. Kualitas turun otomatis bila frame time lambat.
- Aset baru diolah dengan `tools/process_extra.py`.

**Revisi gameplay (2026-12-18)**:
- **Level:** naik tiap 220 unit jarak. Kecepatan dasar 15 → +2,4 per level (maks. 38), menyusul target dengan mulus. Rintangan makin padat per level: level 1–2 satu baris per pola; level 3+ dua baris; level 7+ tiga baris; peluang dua rintangan sebaris, penghadang karakter, dan monyet melintas (level 4+) naik; pola bunga-saja dan jeda antar-pola makin pendek. Tiap baris selalu menyisakan jalur aman, dan jalur aman baris berurutan berdekatan (diuji 500 seed). Toast "LEVEL n!" dan chip level di HUD.
- **Power-up boost:** ikon bola biru berpanah, muncul berkala (tiap ±280–440 unit) di tengah barisan bunga yang aman. Efek 5 detik: kecepatan ×1,6, menerjang rintangan (hancur, +5 poin), bunga bernilai ganda, pengejar menjauh, aura emas dan garis kecepatan. Meter BOOST di HUD.
- **Rahwana pengejar:** muncul dari bawah layar di belakang kijang. Mengintip saat aman, menyergap saat nyawa hilang lalu pelan-pelan menjauh (tetap lebih dekat bila nyawa tinggal satu), menangkap saat game over, menjauh saat boost. **Sprite masih sementara** (olahan dari RAHWANA.png tampak depan); prompt untuk sprite asli tampak belakang ada di PROMPT-POSE-KIJANG.md.
- **Animasi lari:** crossfade kontinu antar-pose (tanpa pergantian mendadak) + naik-turun tiap langkah, miring, dan peregangan kecil; kecepatan langkah ikut kecepatan lari; transisi lompat, geser lane, dan tersandung memudar masuk/keluar. Frame tambahan (run3, run4) cukup ditambahkan ke daftar `RUN`.
- Parameter uji pengembangan: `?level=6 &boost &hurt &god`.

**Revisi papan skor (2026-12-18):** avatar maskot diganti **foto pemain**. Foto diambil dari webcam saat nyawa terakhir hilang (cadangan: potret terbaru dari 8 detik terakhir), dipotong persegi di sekitar wajah, dicerminkan seperti pratinjau, mahkota ikut tergambar, disimpan sebagai JPEG 192 px (±7 KB) di `localStorage` bersama skor. Ditampilkan bulat di papan skor (layar tunggu dan hasil). Pengaman privasi: tidak diunggah ke mana pun; catatan di layar papan skor dan hasil; operator bisa menghapus semuanya (Ctrl+Shift+Delete); bisa dimatikan dengan `?nophoto`; data foto divalidasi (hanya data URL JPEG/WebP wajar) sebelum ditampilkan. Keputusan ini **mengubah** keputusan privasi sebelumnya (tidak menyimpan foto wajah).

Uji otomatis: 63 tes (logika kontrol wajah, penempatan mahkota, potret pemain, simulasi game, papan skor), uji asap kamera palsu, dan uji alur game headless (judul → hitung mundur → main → kalah → hasil → menu).

Struktur kode: `src/input/` (types, mapper, face-tracker), `src/game/` (sim, render, scoreboard, audio), `src/ui/` (ui.ts + ui.css, gallery), `src/main.ts` (kontroler game), `src/facelab/` (halaman uji kontrol). Model MediaPipe dan wasm lokal di `public/models` dan `public/wasm` (`npm run setup:mediapipe`).

Cadangan operator (keyboard): Enter = mulai, panah/A/D = lane, Spasi/W/Atas = lompat, M = bisukan. Parameter URL: `?nocam` (tanpa kamera), `?auto` (muat otomatis tanpa klik), `?cpu=1` (deteksi di CPU).

---

## 15. Glosarium
- **Endless runner**: game lari tanpa akhir, makin cepat.
- **Lane**: jalur lari paralel (3 jalur).
- **Face tracking**: melacak posisi/gerak wajah, bukan mengenali identitas.
- **Landmark / blendshape**: titik-titik wajah / nilai ekspresi (mulut, alis) dari MediaPipe.
- **Billboard sprite**: gambar 2D yang selalu menghadap kamera di dunia 3D.
- **Kalibrasi**: menentukan posisi netral dan jangkauan gerak wajah tiap pemain.
- **Attract mode**: tampilan demo saat tidak ada pemain, untuk menarik pengunjung.
- **Gesture Recognizer**: model MediaPipe yang mengenali isyarat tangan, termasuk `Thumb_Up`.
