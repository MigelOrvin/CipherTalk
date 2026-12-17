# CipherTalk

Prototipe praktikum kriptografi untuk dua pengguna per percakapan pada satu komputer. Gunakan nama dan kata sandi fiktif. Tidak perlu XAMPP, Flask, Git, atau akun cloud.

## Menjalankan di Windows 11

1. Ekstrak seluruh ZIP ke folder yang bisa ditulis. Gunakan Node.js x64 yang menyediakan node:sqlite dan crypto.argon2. Versi pengujian 24.24.0. Jalankan node -v di CMD untuk melihat versi.
2. Klik Mulai.bat atau buka CMD di folder yang berisi server.js dan jalankan npm start. Dependensi ws beserta lisensinya sudah disertakan untuk demo offline. Jika folder node_modules hilang, jalankan npm ci --ignore-scripts dengan internet.
3. Biarkan terminal terbuka. Jika port 3030 sudah dipakai, periksa apakah CipherTalk sudah berjalan. Gunakan alamat yang sama setiap kali agar kunci lokal tersedia.
4. Di Chrome buka http://127.0.0.1:3030 lalu pilih Daftar. Buat akun migel. Di Edge buka alamat yang sama dan buat akun nara. Nama memakai 3–20 karakter huruf Latin, angka atau garis bawah. Kata sandi 8–128 karakter. Dua tab dalam profil yang sama berbagi cookie, gunakan dua browser atau profil terpisah.
5. Klik nama kontak. Klik ikon informasi untuk membuka detail keamanan jika panel tersembunyi. Bandingkan kode migel pada kedua layar, lalu kode nara pada kedua layar. Jika cocok, tandai di kedua browser. Jika kode berbeda, berhenti dan periksa identitas. Verifikasi pertama manual dan opsional. Perubahan setelah penandaan memblokir pengiriman sampai diperiksa ulang.
6. Tulis pesan, tekan Enter untuk mengirim atau Shift+Enter untuk baris baru. Batas 4096 byte UTF-8. Klik gelembung pesan untuk melihat ID, ciphertext beserta tag dan nonce. Jam di gelembung menunjukkan waktu server sesuai zona perangkat. Ikon gembok bukan tanda sudah dibaca.
7. Buka http://127.0.0.1:3030/monitor di tab tambahan. Salin hanya kode setelah tulisan Kode monitor di terminal. Kode dibuat ulang saat server dimulai. Jangan bagikan terminal saat presentasi. Dasbor menampilkan jumlah akun, pengguna online, total pesan, dan 40 pesan terakhir setiap dua detik. Klik ciphertext untuk membukanya.
8. Keluar melalui ikon di samping profil. Hentikan server dengan Ctrl+C. Setelah restart atau refresh, masuk kembali dengan browser asal. Riwayat tersimpan di SQLite, 100 pesan terakhir dimuat untuk pasangan terpilih. Jangan hapus data situs atau menggunakan mode incognito untuk akun permanen.

## Peta kode

| Berkas | Tanggung jawab |
|---|---|
| server.js | HTTP lokal, autentikasi, sesi, SQLite, verifikasi tanda tangan, WebSocket dan API monitor |
| public/index.html dan public/app.js | Halaman masuk, akun, kontak, chat, pemilihan pesan dan perbandingan sidik jari |
| public/crypto.js | Pembuatan kunci, IndexedDB, enkripsi dan dekripsi dengan Web Crypto |
| public/monitor.html dan public/monitor.js | Monitor baca-saja |
| public/style.css, public/sky.svg, public/icons.js | Tampilan responsif dan aset lokal |
| data/chat.sqlite | Dibuat saat pertama kali berjalan. Jangan unggah ke GitHub |
| tests/demo.py | Uji dua browser dan monitor di basis data sementara |
| package.json dan package-lock.json | Perintah npm dan versi dependensi |

## Alur enkripsi

1. Saat pendaftaran, browser membuat pasangan kunci RSA-OAEP 3072 bit dan ECDSA P-256. Kunci privat non-ekstraktabel disimpan di IndexedDB ciphertalk, object store keys. Kunci publik format SPKI dikirim sebagai Base64. Server menerima password akun melalui HTTP loopback dan menyimpan hasil Argon2id dengan salt acak 24 byte, memori 65536 KiB, tiga pass dan satu lane. Password akun tidak dipakai sebagai kunci pesan.
2. Sidik jari adalah SHA-256 atas JSON berisi nama dan kedua kunci publik. Hasil perbandingan disimpan di localStorage. Sidik jari harus dibandingkan lewat jalur tepercaya.
3. Untuk setiap pesan, browser pengirim membuat ID acak 16 byte, kunci AES 32 byte, dan nonce 12 byte. AES-GCM mengenkripsi pesan UTF-8 dengan data terautentikasi tambahan berupa JSON [versi, pengirim, penerima, ID acak]. Tag 16 byte berada di akhir ciphertext.
4. RSA-OAEP dengan SHA-256 membungkus kunci AES dua kali. Salinan peer untuk penerima dan own untuk membuka riwayat pengirim. ECDSA dengan SHA-256 menandatangani header, nonce, ciphertext dan dua kunci terbungkus. Base64 hanya pengodean data biner untuk transportasi.
5. POST /send memverifikasi tanda tangan sesuai akun sesi dan menyimpan paket. WebSocket /live mengirim pemberitahuan perubahan. Klien mengambil ulang riwayat melalui POST /history. Pesan tidak dikirim langsung antarbrowser.
6. Penerima memeriksa tanda tangan, membuka salinan kunci AES yang sesuai menggunakan kunci privat RSA, lalu memverifikasi tag saat dekripsi. Paket yang gagal diverifikasi ditandai dan isinya tidak ditampilkan.

## Penyimpanan dan monitor

| Tabel | Isi |
|---|---|
| users | name (PK), salt, hash, enc (publik RSA), sig (publik ECDSA), created |
| messages | id (PK), sender dan recipient (FK), mid (unik), iv, cipher, own, peer, signature, ts |

Sesi masuk 8 jam berada di memori server. Kode monitor tidak disimpan di SQLite. POST /stats memerlukan kode terpisah. Contoh kueri baca-saja untuk DB Browser for SQLite jika ingin memeriksa database langsung.

```sql
SELECT id, sender, recipient, datetime(ts/1000, 'unixepoch', 'localtime') AS waktu,
       iv, cipher FROM messages ORDER BY id DESC LIMIT 10;
```

## Skenario presentasi 3 menit

- Menit pertama. Buka dua pengguna, tunjukkan sidik jari dan peran kunci publik serta privat.
- Menit kedua. Kirim kalimat yang sama dua kali. Pilih ID pesan di chat dan monitor. Ciphertext untuk ID yang sama cocok di kedua layar. Dua pengiriman berbeda menghasilkan ciphertext berbeda karena kunci dan nonce baru.
- Menit ketiga. Keluar dan masuk kembali untuk membaca riwayat. Jelaskan bahwa monitor masih melihat metadata. Sebutkan batasan dan hasil uji manipulasi.

## Menjalankan tes opsional

Python dan Playwright hanya diperlukan untuk pengujian otomatis. Dari root proyek jalankan di CMD dengan server utama tidak diperlukan.

```cmd
py -m pip install playwright
py -m playwright install chromium
py tests\demo.py
```

Tes memakai port 3098, membuat DB sementara dan menyimpan ulang empat screenshot di folder kerja. Pengubahan ciphertext dilakukan hanya di salinan sementara. Tes ini memeriksa penolakan perubahan melalui tanda tangan sebelum dekripsi, bukan uji tag GCM secara terpisah.

## Batasan

Demo hanya mendengarkan 127.0.0.1 melalui HTTP lokal. Jangan publikasikan melalui LAN atau internet. Akun dan metadata terlihat oleh server. Monitor tidak memuat plaintext. Server yang mengganti kode JavaScript, ekstensi berbahaya atau perangkat yang dikuasai dapat mengakses pesan. Kunci lokal tidak dikunci dengan password terpisah. Logout mengakhiri sesi tanpa menghapus IndexedDB. Tidak ada pemulihan kunci, multi-device, forward secrecy, jaminan urutan pesan, atau audit independen. Timestamp dan ID baris berasal dari server. Semua akun lokal muncul sebagai kontak. Pakai data fiktif.

Referensi ide proyek [Encrypted P2P Chat](https://github.com/CarterPerez-dev/Cybersecurity-Projects/tree/main/PROJECTS/advanced/encrypted-p2p-chat). Implementasi mandiri ini memakai server perantara dan kriptografi hibrida. Tidak menggunakan Signal Protocol, X3DH, Double Ratchet ataupun passkey. Library ws didistribusikan bersama lisensi MIT di node_modules/ws/LICENSE.
