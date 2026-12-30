# Phase 2 — Arena Latihan

Mode awal latihan memakai ulang arena Aruna. Tekan T untuk kembali ke tantangan asli. B mengubah alokasi dua poin uji, N mengulang sesi. Angka fokus adalah prototipe efek pasif yang bisa dibandingkan tanpa membuka item. Cerita asal, perlengkapan, buku jurus dan dua pohon permanen dijelaskan dalam GAME_DESIGN.md sebagai arah pengembangan.

## Hasil verifikasi

- Node 24, npm test lulus 9/9. Meliputi batas arena, jeda, transformasi, jarak, pertahanan, menang dan kalah di Aruna, restart, pad tiruan, pergantian ronde, batas kerusakan, antrean, pembatalan dan tiga fokus elemen.
- npm run build lulus dengan pemeriksaan TypeScript strict. JS 7,89 MB atau 1,67 MB gzip masih mendapat peringatan ukuran Vite.
- Chromium headless WebGL 2 SwiftShader pada build produksi menguji HUD, R, B, jeda, berpindah arena, reset, gerakan dan Q. Dampak pertama 48 pada penjaga 140 HP menyisakan 92 HP dan menunjukkan 9,6 DPS. Lihat preview.jpg dan docs/training-fire.jpg.
- Pemeriksaan geometri terpisah memakai pose.ts yang dibundel sementara lewat esbuild. Sampel 101 waktu serangan berat pada split 0, 0,5 dan 1. Jarak ujung lengan bawah dengan titik genggam dan selisih sambungan bilah gabungan di bawah 0,00001 unit. Uji ini tidak memeriksa tabrakan pakaian atau anatomi.
- Pengukuran terpisah saat optimasi sebelum penyetelan kamera terakhir membandingkan Aruna diam dengan tiga musuh di 800 × 480. Instrumentasi fungsi draw WebGL 2 selama lima frame setelah pemanasan menunjukkan 339–340 panggilan per frame di Phase 1 dan 138–139 setelah penggabungan mesh. Angka ini bukan pengukuran FPS.

## Batas dan langkah berikutnya

Belum ada pengujian WebGPU fisik, gamepad fisik, atau sesi penuh manual. Durasi timer mengikuti waktu simulasi yang melambat pada perangkat sangat lambat. Kamera bisa menembus dekorasi, tangan dapat menutupi bilah, dan segmen siku dapat meregang. Pose prosedural tanpa animasi jari. Raja memakai logika dasar penjaga. Belum ada save, toko, inventaris, drop, pilihan jurus, skill tree permanen, audio atau peta tambahan. Lanjutkan dari ROADMAP.md.

## 2.1

Genggaman gabungan memakai tangan kanan saja. Tangan kiri memegang es setelah transformasi. Pemeriksaan geometri dua tangan di atas hanya berlaku untuk Phase 2 awal. Build dan sembilan tes Node lulus. Gambar preview.jpg menunjukkan pose baru. Gaya masih low-poly dengan siku prosedural dan tangan tanpa sendi jari. Periksa jarak bebas bilah terhadap badan saat menambah animasi baru.
