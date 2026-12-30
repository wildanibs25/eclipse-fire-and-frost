# Arsitektur runtime

- src/main.ts memilih WebGPU lewat deteksi dukungan dan initAsync. Kegagalan beralih ke Babylon Engine yang memilih WebGL 2 bila tersedia. Loop membaca input, menjalankan Game.step, menyinkronkan transform, proyeksi label dan HUD, lalu merender. Delta dibatasi 60 ms sehingga simulasi melambat pada FPS sangat rendah.
- src/input.ts memisahkan tombol ditahan dan aksi sekali tekan. Polling navigator.getGamepads menggunakan indeks standar dan deadzone per sumbu 0,18. Tambahkan sumber touch dengan menghasilkan aksi yang sama sebelum step. Perangkat nonstandar memerlukan profil sendiri.
- src/game.ts menyimpan posisi XZ, timer dalam detik, sumber daya dan FSM implisit. Serangan mengenai sektor depan sekali setelah 36% durasi. Lock mengarahkan kamera, bantuan serangan memilih lawan terdekat. Batas arena radial menggantikan mesin fisika.
- src/art.ts membangun mesh, material bersama, tekstur langit dan rig sederhana. Geometri statis digabung per material. Rig bergerak dengan rotasi lokal tanpa berkas animasi eksternal.
- index.html memuat overlay DOM dan ikon SVG. Tidak ada server aplikasi, akun, atau persistensi. Simpan data murni berversi ketika menambahkan IndexedDB. Jangan serialisasi scene.

## Phase 2

Game(true) membuka latihan. Game() mempertahankan Aruna untuk regresi. spawn memakai ulang tiga slot dan memilih satu lawan. damage adalah satu jalur untuk serangan, parry, dan bakar, dengan batas HP tersisa. recent menyimpan jendela lima detik waktu simulasi. UI memanfaatkan 16 label angka dan 24 partikel status yang dapat dipakai ulang.

pose.ts menghitung posisi dua ujung gagang relatif terhadap badan. Kedua bilah memakai sumbu bersama pada mode gabungan dan berinterpolasi menuju dua pose terpisah. Sejak 2.1 sarung tangan mengikuti target masing-masing. Gagang bawah mengikuti tangan kanan dan gagang atas bebas. Saat terpisah bilah es berpindah ke kiri. Posisi siku mengikuti arah tekukan dan jarak bahu ke tangan. Segmen dapat memanjang pada pose ekstrem. Model belum memakai rig kerangka dengan batas sendi.

art.ts menyatukan bagian kaku per material saat induknya masih berada di titik nol. Jangan gabungkan sendi bergerak. Transform dekorasi tetap dibekukan. main.ts menyimpan nilai HTML terakhir untuk mengurangi pembuatan ulang elemen. Buffer satu aksi berjalan pada waktu simulasi, demikian pula status elemen dan jeda spawn.
