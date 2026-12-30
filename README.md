# Eclipse — Fire & Frost
 
Versi 2.1 memakai tangan kanan untuk sabit gabungan. Tekan R untuk memisahkan pedang api di kanan dan es di kiri.

Prototipe aksi pemain tunggal untuk browser desktop. Permainan dimulai di Arena Latihan. Tekan T untuk masuk ke Reruntuhan Aruna dan menghadapi dua penjaga serta Raja Abu.

## Membandingkan build

1. Tekan B untuk memilih Api 2 / Es 0, Api 0 / Es 2, atau Api 1 / Es 1. N mengulang sesi dengan fokus terakhir.
2. Dekati lawan, tekan L untuk mengunci kamera, lalu gunakan Q dan perhatikan angka oranye. Bandingkan total setelah tiga detik dengan fokus berbeda. E membekukan lalu memperlambat pergerakan sesuai alokasi es.
3. Uji rangkaian J, J, K dalam mode gabungan dan terpisah. Tekan serangan berikutnya menjelang akhir ayunan. Hindar setelah dampak untuk membatalkan pemulihan.
4. Total menghitung HP lawan yang benar-benar hilang. DPS menjumlahkan kerusakan dalam lima detik simulasi terakhir lalu membaginya dengan lima, termasuk waktu tanpa serangan. N mereset total dan DPS.

Setiap lawan yang tumbang diganti setelah tiga detik. HP, stamina, dan mana pulih saat ronde baru. Raja Abu hadir setiap ronde ketiga. Jika gugur, tekan Enter untuk mulai lagi. Sesi tidak tersimpan setelah halaman dimuat ulang.

## Menjalankan

Gunakan Node.js 24 dan npm. Dari direktori proyek jalankan `npm ci` lalu `npm run dev`. Buka URL localhost yang dicetak Vite. Untuk memeriksa rilis jalankan `npm test`, `npm run build`, kemudian `npm run preview`. Sajikan dist melalui HTTP di root situs. Gunakan HTTPS atau localhost untuk WebGPU dan Gamepad API.

## Kontrol

| Aksi | Desktop | Gamepad standar Xbox / PS |
|---|---|---|
| Fokus latihan | B | D-pad atas |
| Ulang sesi | N | D-pad bawah |
| Latihan / Aruna | T | D-pad kiri |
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

Klik pertama juga menyerang. Esc dapat melepas kursor lebih dahulu. Tekan tombol gamepad agar browser mengenalinya. HUD memakai singkatan Xbox. Merah menunjukkan HP, biru mana, hijau stamina. Dekati musuh sebelum memakai es lalu serang beruntun. Satu serangan bisa diantrekan hingga 220 ms sebelum karakter siap.

## Status

Lihat [progres dan batas pengujian](docs/PROGRESS.md), [desain](docs/GAME_DESIGN.md), [arsitektur](docs/ARCHITECTURE.md), [rencana](docs/ROADMAP.md), [riwayat](docs/CHANGELOG.md) dan [lisensi](docs/ASSET_LICENSES.md).
