# Eclipse — Fire & Frost

Prototipe aksi pemain tunggal untuk browser desktop. Masuki Reruntuhan Aruna, kalahkan dua penjaga dan hadapi Raja Abu di bawah gerhana.

## Menjalankan

Gunakan Node.js 24 dan npm. Dari direktori proyek jalankan `npm ci` lalu `npm run dev`. Buka URL localhost yang dicetak Vite. Untuk memeriksa rilis jalankan `npm test`, `npm run build`, kemudian `npm run preview`. Sajikan dist melalui HTTP di root situs. Gunakan HTTPS atau localhost untuk WebGPU dan Gamepad API.

## Kontrol

| Aksi | Desktop | Gamepad standar Xbox / PS |
|---|---|---|
| Bergerak | WASD | stik kiri |
| Kamera | klik arena lalu gerakkan mouse | stik kanan |
| Ringan / berat | J / K atau klik kiri / kanan | X / Y atau □ / △ |
| Hindar | Spasi atau Shift kiri | A / B atau × / ○ |
| Tahan blok, tekan sesaat sebelum kena untuk parry | F | LB / L1 |
| Kunci target | L atau klik tengah | R3 |
| Api / es | Q / E | LT / RT atau L2 / R2 |
| Ubah bentuk | R | RB / R1 |
| Jeda dan lanjut | Esc | Start / Options |
| Ulang setelah hasil | Enter atau Spasi | A atau B |

Klik pertama juga menyerang. Esc dapat melepas kursor lebih dahulu. Tekan tombol gamepad agar browser mengenalinya. HUD memakai singkatan Xbox. Merah menunjukkan HP, biru mana, hijau stamina. Dekati musuh sebelum memakai es lalu serang beruntun. Masukan serangan perlu ditekan ulang setelah animasi selesai.

## Status

Lihat [progres dan batas pengujian](docs/PROGRESS.md), [desain](docs/GAME_DESIGN.md), [arsitektur](docs/ARCHITECTURE.md), [rencana](docs/ROADMAP.md), [riwayat](docs/CHANGELOG.md) dan [lisensi](docs/ASSET_LICENSES.md).
