# Efek Suara KIJANG KENCANARUN

Status: **sudah diunduh dan dipilih (sementara, belum didengar langsung)**. 13 file siap pakai ada di `public/audio/sfx/`. Lisensi: Kenney CC0 (file LICENSE ada di folder itu) dan paket wobbleboxx CC0 (tertulis CC0 di halaman OpenGameArt). Kredit ada di [CREDITS.md](../CREDITS.md).

## Daftar kebutuhan

| ID | Kejadian | Karakter suara | Durasi |
|---|---|---|---|
| sfx_coin | Ambil koin emas | "ting" cerah; ideal bernuansa gamelan (bonang/saron) | < 0,3 s |
| sfx_coin_big | Ambil koin besar/permata | Ting bertingkat naik, lebih meriah | ~0,6 s |
| sfx_jump | Lompat | Whoosh pendek naik | ~0,3 s |
| sfx_land | Mendarat | Tap lembut | < 0,2 s |
| sfx_lane | Geser lane | Swish ringan | < 0,2 s |
| sfx_hit | Tabrakan | Benturan lucu (bonk), tidak menyeramkan | ~0,5 s |
| sfx_life_lost | Nyawa berkurang | Nada turun pendek | ~0,6 s |
| sfx_gameover | Game over | Jingle sedih-lucu pendek | 1–2 s |
| sfx_detect | Isyarat anggukan/jempol terbaca | Ding konfirmasi | < 0,3 s |
| sfx_countdown | Hitung mundur 3-2-1 + "Mulai!" | Tik ×3 + tik tinggi | 0,2 s tiap bunyi |
| sfx_highscore | Masuk papan skor | Fanfare pendek | ~1,5 s |
| sfx_pause | Wajah hilang / pause | Nada netral | < 0,3 s |

Musik latar: sudah ada di `D:\PROJECT\ASSET LOKACITA\ASET JINGLE\`.

## Sumber CC0 yang ditemukan

| Sumber | Isi | Cocok untuk |
|---|---|---|
| [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) | 100 efek antarmuka, CC0 | detect, countdown, pause, klik |
| [Kenney UI Audio](https://kenney.nl/assets/ui-audio) | 50 efek UI, CC0 | detect, countdown |
| [Kenney Digital Audio](https://kenney.nl/assets/digital-audio) | Efek bergaya digital, CC0 (isi belum saya periksa rinci) | jump, lane, hit |
| [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | 50 efek foley (langkah, koin, dll.), CC0 | land, hit, koin |
| [Level Up, Power Up, Coin Get (13 sounds)](https://opengameart.org/content/level-up-power-up-coin-get-13-sounds) | 13 efek level up/koin, CC0 | coin, coin_big, highscore |
| [10 8bit coin sounds](https://opengameart.org/content/10-8bit-coin-sounds) | 10 bunyi koin 8-bit, CC0 | coin (gaya retro) |
| [12 Coin Sound Effects](https://opengameart.org/node/123368) | 12 bunyi koin sungguhan, CC0 | coin (gaya natural) |
| [Airos CC0 SFX](https://opengameart.org/content/airos-cc0-sfx) | Koleksi besar efek CC0 | cadangan semua kategori |

Catatan:
- Kenney: kredit tidak wajib. Sebut "Kenney.nl" di halaman kredit tetap sopan.
- Saya belum menemukan paket khusus lompat/benturan yang terkonfirmasi; yang paling mungkin ada di Kenney Digital/RPG Audio atau Airos. Perlu didengar langsung.

## Rekomendasi

1. **Dasar**: ambil dari paket Kenney (UI/Interface/Digital/RPG) + pack "Level Up, Power Up, Coin Get". Semua CC0, aman dipakai di acara komersial.
2. **Koin bernuansa gamelan** (pembeda identitas LOKACITA): sintetis dengan Web Audio, yaitu nada logam (sinus + harmonik tak bulat, decay 0,25 s) pada tangga nada pelog/slendro, tiap koin berurutan naik satu nada. Tidak butuh file dan unik. Bisa saya buat saat implementasi.
3. **Cadangan penuh**: semua efek di atas juga bisa disintesis dengan Web Audio sehingga game tetap punya suara walau file tidak ada.
4. Audio dikonversi ke `.ogg` (atau `.mp3`) mono 44,1 kHz, volume dinormalisasi, total < 2 MB.
5. Catat sumber dan lisensi tiap file terpakai di `CREDITS.md` di akar project.

## Hasil pemetaan (sementara)

Dipilih dari nama dan durasi file, belum dari mendengarkan. Tolong dengar dan beri tahu mana yang kurang cocok.

| File di `public/audio/sfx/` | Sumber | Durasi |
|---|---|---|
| sfx_coin | OpenGameArt `Coin01` (dipotong 0,6 s) | 0,6 s |
| sfx_coin_big | Kenney `confirmation_004` | 0,5 s |
| sfx_jump | Kenney `maximize_001` | 0,26 s |
| sfx_land | Kenney `drop_001` | 0,13 s |
| sfx_lane | Kenney `toggle_001` | 0,16 s |
| sfx_hit | Kenney `error_001` | 0,17 s |
| sfx_life_lost | Kenney `minimize_004` | 0,43 s |
| sfx_gameover | OpenGameArt `Downer01` | 1,6 s |
| sfx_detect | Kenney `confirmation_003` | 0,32 s |
| sfx_countdown | Kenney `tick_004` | 0,05 s |
| sfx_go | Kenney `confirmation_001` | 0,29 s |
| sfx_highscore | OpenGameArt `Rise02` | 1,6 s |
| sfx_pause | Kenney `close_001` | 0,15 s |

Total ±540 KB. Format WAV mono 16-bit (belum dikompres ke OGG karena tidak ada ffmpeg di PC ini; ukurannya sudah kecil).

Hasil pencarian jujur: paket yang terunduh adalah efek antarmuka dan nada, bukan efek lompat/benturan yang sebenarnya. `sfx_jump`, `sfx_hit`, `sfx_land` kemungkinan terdengar seperti bunyi UI. Rencana perbaikan: ganti ketiganya dengan sintesis Web Audio (whoosh, bonk) saat implementasi, dan koin diganti nada gamelan sintetis.
