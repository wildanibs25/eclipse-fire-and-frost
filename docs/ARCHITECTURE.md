# Arsitektur runtime

- src/main.ts memilih WebGPU lewat deteksi dukungan dan initAsync. Kegagalan beralih ke Babylon Engine yang memilih WebGL 2 bila tersedia. Loop membaca input, menjalankan Game.step, menyinkronkan transform, proyeksi label dan HUD, lalu merender. Delta dibatasi 60 ms sehingga simulasi melambat pada FPS sangat rendah.
- src/input.ts memisahkan tombol ditahan dan aksi sekali tekan. Polling navigator.getGamepads menggunakan indeks standar dan deadzone per sumbu 0,18. Tambahkan sumber touch dengan menghasilkan aksi yang sama sebelum step. Perangkat nonstandar memerlukan profil sendiri.
- src/game.ts menyimpan posisi XZ, timer dalam detik, sumber daya dan FSM implisit. Serangan mengenai sektor depan sekali setelah 42% durasi. Lock mengarahkan kamera, bantuan serangan memilih lawan terdekat. Batas arena radial menggantikan mesin fisika.
- src/art.ts membangun mesh, material bersama, tekstur langit dan rig sederhana. Geometri statis digabung per material. Rig bergerak dengan rotasi lokal tanpa berkas animasi eksternal.
- index.html memuat overlay DOM dan ikon SVG. Tidak ada server aplikasi, akun, atau persistensi. Simpan data murni berversi ketika menambahkan IndexedDB. Jangan serialisasi scene.
