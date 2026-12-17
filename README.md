# CipherTalk

CipherTalk adalah aplikasi percakapan satu lawan satu untuk praktikum kriptografi. Dua pengguna dapat bertukar pesan di satu komputer dan membandingkan isi pesan di browser dengan data terenkripsi yang tersimpan di server.

**Untuk mencoba di Windows 11**, pasang Node.js, unduh dan ekstrak seluruh proyek, lalu klik dua kali `Mulai.bat`. Siapkan koneksi internet untuk instalasi pertama.

## Persyaratan

| Komponen | Kebutuhan |
| --- | --- |
| Node.js | Minimal **24.7.0** dengan dukungan `node:sqlite` dan `node:crypto.argon2`. Disarankan menggunakan rilis LTS 24.x dengan pembaruan terbaru. |
| npm | Gunakan npm yang disertakan bersama Node.js. |
| Browser | Dua profil browser terpisah, misalnya Chrome dan Edge, dengan Web Crypto dan IndexedDB aktif. |
| Koneksi internet | Diperlukan untuk mengunduh proyek dan memasang dependensi pertama kali. Demo selanjutnya dapat berjalan secara lokal. |
| Git | Opsional jika menggunakan **Download ZIP**. |

Unduh [Node.js](https://nodejs.org/en/download), lalu buka CMD baru dan periksa versi yang aktif.

```cmd
node -v
npm -v
```

SQLite sudah tersedia melalui Node.js. Aplikasi dapat dijalankan tanpa XAMPP, MySQL atau Python.

## Instalasi dan menjalankan aplikasi

### 1. Ambil kode sumber

- **Melalui ZIP** — Pada halaman GitHub, pilih **Code → Download ZIP**. Ekstrak seluruh folder ke lokasi yang dapat ditulis, misalnya Documents. Buka folder yang berisi `server.js` dan `package.json`.
- **Melalui Git** — Pilih **Code → HTTPS**, lalu salin URL repositori. Di CMD, ganti `URL_REPOSITORI` dengan URL yang disalin. Perintah berikut memberi nama folder lokal `CipherTalk`.

```cmd
git clone URL_REPOSITORI CipherTalk
cd CipherTalk
```

### 2. Jalankan dengan salah satu cara berikut

**Cara A · Windows 11**

Klik dua kali `Mulai.bat`. Skrip memeriksa dukungan Node.js, menjalankan `npm ci --ignore-scripts` jika modul `ws` belum tersedia, lalu menjalankan `node server.js`. Biarkan jendela terminal terbuka selama aplikasi digunakan.

**Cara B · Terminal**

Buka terminal di folder yang berisi `package.json`. Untuk instalasi pertama, jalankan kedua perintah berikut secara berurutan.

```sh
npm ci --ignore-scripts
npm start
```

Pada penggunaan berikutnya, cukup jalankan `npm start`. Setelah memperbarui kode dari GitHub, jalankan kembali `npm ci --ignore-scripts` apabila daftar atau versi dependensi berubah.

> Folder `node_modules/` masuk dalam `.gitignore`. npm memasang dependensi sesuai `package-lock.json`. Pastikan `package.json` dan `package-lock.json` tetap ada di repositori.

### 3. Buka aplikasi

| Halaman | Alamat |
| --- | --- |
| Percakapan | [http://127.0.0.1:3030](http://127.0.0.1:3030) |
| Monitor server | [http://127.0.0.1:3030/monitor](http://127.0.0.1:3030/monitor) |

Jika terminal sudah menampilkan alamat dan kode monitor, server siap digunakan. Gunakan alamat dan port yang sama setiap kali masuk agar browser dapat menemukan kunci lokal. Tekan **Ctrl+C** di terminal untuk menghentikan server.

## Mencoba percakapan dan monitor

1. Buka halaman percakapan di Chrome. Pilih **Daftar** dan buat akun contoh `migel`. Gunakan nama sepanjang 3–20 karakter berupa huruf Latin, angka atau garis bawah. Kata sandi harus sepanjang 8–128 karakter. Gunakan data fiktif.
2. Buka alamat yang sama di Edge dan daftarkan `siska`. Dua tab biasa dalam satu profil berbagi cookie sesi, sehingga gunakan browser atau profil yang berbeda.
3. Pilih kontak. Buka **Detail keamanan** melalui ikon sidik jari jika panel tersembunyi. Bandingkan kode Migel di kedua layar, lalu kode Siska di kedua layar. Pilih **Kode sudah cocok** hanya jika kedua pasang kode sesuai. Jika berbeda, periksa identitas pengguna sebelum mengirim pesan.
4. Kirim teks yang sama dua kali. Tekan **Enter** untuk mengirim atau **Shift+Enter** untuk membuat baris baru. Batas setiap pesan adalah 4.096 byte UTF-8.
5. Buka monitor di tab tambahan. Masukkan hanya nilai setelah tulisan **Kode monitor** di terminal. Kode berubah setiap server dijalankan ulang. Hindari menampilkan kode saat berbagi layar.
6. Klik gelembung pesan di chat, lalu buka ciphertext dengan ID yang sama di monitor. Nilai untuk ID yang sama harus cocok. Dua pengiriman teks yang sama menghasilkan ciphertext berbeda karena browser membuat kunci dan nonce baru untuk setiap pesan.
7. Keluar melalui ikon di samping profil. Masuk kembali dari profil browser asal untuk membaca riwayat.

Monitor memperbarui jumlah akun, pengguna online, total pesan, dan 40 pesan terbaru setiap dua detik. Monitor menampilkan metadata, nonce, serta ciphertext beserta tag. Ikon gembok pada chat menunjukkan enkripsi pesan dan tidak menyatakan status baca.

## Alur kerja

### Registrasi dan login

Browser membuat pasangan kunci RSA-OAEP 3072 bit dan ECDSA P-256. Kunci privat disimpan sebagai objek yang tidak dapat diekspor melalui Web Crypto di IndexedDB. Browser mengirim kedua kunci publik dalam format SPKI yang dikodekan sebagai Base64.

Server menerima kata sandi melalui HTTP lokal dan menyimpan hasil Argon2id dengan salt acak 24 byte, memori 64 MiB, tiga iterasi, dan satu lane. Saat login, server memeriksa kata sandi dan kecocokan kunci publik. Kata sandi akun tidak digunakan sebagai kunci pesan.

Sidik jari dibuat dengan SHA-256 atas JSON yang memuat nama pengguna dan kedua kunci publik. Verifikasi pertama bersifat manual. Setelah pengguna menandai kode sebagai cocok, perubahan sidik jari akan memblokir pengiriman sampai diperiksa kembali.

### Pengiriman dan penerimaan pesan

```mermaid
sequenceDiagram
    participant A as Browser Migel
    participant S as Server Node.js
    participant D as SQLite
    participant B as Browser Siska
    A->>A: Enkripsi pesan, bungkus kunci dan tanda tangani paket
    A->>S: POST /send
    S->>S: Periksa sesi dan tanda tangan
    S->>D: Simpan paket terenkripsi
    S-->>B: Notifikasi WebSocket /live
    B->>S: POST /history
    S->>D: Ambil riwayat percakapan
    D-->>S: Paket terenkripsi
    S-->>B: Riwayat percakapan
    B->>B: Verifikasi tanda tangan, buka kunci dan dekripsi
```

| Tahap | Proses |
| --- | --- |
| 1. Enkripsi | Browser membuat ID pesan 16 byte, kunci AES 32 byte dan nonce 12 byte secara acak. AES-256-GCM mengenkripsi teks UTF-8. Versi protokol, pengirim, penerima dan ID pesan menjadi data terautentikasi tambahan (AAD). |
| 2. Perlindungan kunci | RSA-OAEP dengan SHA-256 membungkus kunci AES yang sama dua kali. Penerima membuka salinan `peer`, sedangkan pengirim membuka `own` untuk membaca riwayatnya. |
| 3. Penandatanganan | ECDSA P-256 dengan SHA-256 menandatangani header, nonce, ciphertext beserta tag dan kedua salinan kunci terbungkus. Base64 digunakan untuk mengodekan data biner. |
| 4. Penyimpanan | Server memeriksa tanda tangan berdasarkan akun sesi, menyimpan paket di SQLite dan mengirim notifikasi melalui WebSocket. Browser mengambil hingga 100 pesan terakhir untuk pasangan pengguna tersebut melalui HTTP. |
| 5. Pembacaan | Browser memverifikasi tanda tangan pengirim, membuka kunci AES dengan kunci privat RSA dan memeriksa tag GCM saat dekripsi. Pesan yang gagal diverifikasi ditandai tanpa menampilkan isinya. |

## Database dan penyimpanan lokal

Server membuat `data/chat.sqlite` beserta tabelnya saat pertama kali dijalankan. Setiap baris pada `messages` merujuk ke dua akun pada `users` melalui kolom `sender` dan `recipient`.

| Tabel | Kolom | Keterangan |
| --- | --- | --- |
| `users` | `name` | Nama pengguna sekaligus primary key. |
| `users` | `salt`, `hash` | Salt dan hasil hashing kata sandi dengan Argon2id. |
| `users` | `enc`, `sig` | Kunci publik RSA untuk membungkus kunci dan kunci publik ECDSA untuk memeriksa tanda tangan. |
| `users` | `created` | Waktu pembuatan akun. |
| `messages` | `id`, `mid` | Primary key dari SQLite dan ID acak unik dari browser. |
| `messages` | `sender`, `recipient` | Foreign key yang merujuk ke `users.name`. |
| `messages` | `iv`, `cipher` | Nonce dan ciphertext yang diikuti tag autentikasi 16 byte. |
| `messages` | `own`, `peer` | Kunci AES yang dibungkus untuk pengirim dan penerima. |
| `messages` | `signature`, `ts` | Tanda tangan ECDSA paket dan waktu penyimpanan di server. |

Untuk melihat sepuluh pesan terakhir di DB Browser for SQLite, buka `data/chat.sqlite` dan jalankan kueri baca-saja berikut.

```sql
SELECT id, sender, recipient,
       datetime(ts / 1000, 'unixepoch', 'localtime') AS waktu,
       iv, cipher
FROM messages
ORDER BY id DESC
LIMIT 10;
```

| Lokasi lain | Data |
| --- | --- |
| IndexedDB browser | Pasangan kunci lokal dalam database `ciphertalk`, object store `keys`. |
| localStorage | Sidik jari yang sudah dikonfirmasi pengguna. |
| Cookie `ct` | ID sesi login. |
| Memori server | Sesi hingga delapan jam dan kode monitor untuk proses server yang sedang aktif. |

## Struktur proyek

| Berkas | Fungsi |
| --- | --- |
| `Mulai.bat` | Pemeriksaan lingkungan, pemasangan dependensi awal dan peluncuran server di Windows. |
| `package.json`, `package-lock.json` | Perintah npm, daftar dependensi dan versi yang dikunci. |
| `server.js` | HTTP, autentikasi, sesi, SQLite, verifikasi tanda tangan, WebSocket dan API monitor. |
| `public/index.html`, `public/app.js` | Registrasi, login, kontak, percakapan dan verifikasi sidik jari. |
| `public/crypto.js` | Pembuatan dan penyimpanan kunci, enkripsi, tanda tangan, verifikasi dan dekripsi. |
| `public/monitor.html`, `public/monitor.js` | Monitor baca-saja melalui `POST /stats`. |
| `public/style.css`, `public/sky.svg`, `public/icons.js` | Tampilan, ilustrasi dan ikon. |
| `tests/demo.py` | Uji otomatis opsional menggunakan Python, Playwright dan Chromium. |

## Kendala umum

| Gejala | Langkah penyelesaian |
| --- | --- |
| `No such built-in module: node:sqlite` atau Argon2 tidak tersedia | Periksa `node -v` dan `where node` di CMD. Pasang Node.js yang kompatibel, lalu buka ulang CMD atau VS Code. |
| `Cannot find module 'ws'` | Pastikan terminal berada di folder yang memuat `package-lock.json`, lalu jalankan `npm ci --ignore-scripts`. |
| `EADDRINUSE` | Periksa apakah server sudah aktif di port 3030. Gunakan proses yang sudah berjalan atau hentikan dengan Ctrl+C sebelum memulai ulang. |
| Kunci akun tidak ditemukan | Gunakan browser, profil, alamat dan port yang dipakai saat mendaftar. Jika IndexedDB telah terhapus, kunci tidak dapat dipulihkan. |
| Kode monitor ditolak | Salin kode dari terminal server yang sedang aktif. |

## Batasan keamanan

- CipherTalk adalah prototipe pembelajaran untuk satu komputer. Server hanya mendengarkan `127.0.0.1` melalui HTTP lokal. Jangan membuka akses melalui LAN atau internet.
- Server dapat melihat akun, pengirim, penerima, waktu dan ukuran paket. ID baris SQLite serta waktu server berada di luar tanda tangan pengirim. Aplikasi tidak menjamin urutan pesan.
- Kunci privat terikat pada profil browser. Logout mengakhiri sesi dan tetap menyimpan kunci di IndexedDB. Kunci tidak dilindungi kata sandi terpisah. Hindari mode privat dan jangan hapus data situs jika masih memerlukan riwayat.
- Belum ada dukungan multi-perangkat, pemulihan kunci atau *forward secrecy*. Kebocoran kunci privat RSA dapat membahayakan kerahasiaan riwayat pesan.
- Semua akun lokal muncul sebagai kontak. Perangkat, ekstensi atau server yang menyajikan JavaScript berbahaya dapat mengakses isi percakapan. Aplikasi belum diaudit secara independen. Gunakan data fiktif.

## Referensi dan atribusi

Ide aplikasi mengacu pada [Encrypted P2P Chat dari CarterPerez-dev](https://github.com/CarterPerez-dev/Cybersecurity-Projects/tree/main/PROJECTS/advanced/encrypted-p2p-chat). CipherTalk menggunakan server perantara dan kriptografi hibrida. Implementasi ini tidak menggunakan Signal Protocol, X3DH, Double Ratchet atau passkey.

- [Node.js Crypto — Argon2](https://nodejs.org/api/crypto.html#cryptoargon2algorithm-parameters-callback)
- [Node.js SQLite](https://nodejs.org/api/sqlite.html)
- [npm ci](https://docs.npmjs.com/cli/commands/npm-ci/)
- [ws — lisensi MIT](https://github.com/websockets/ws/blob/master/LICENSE)
- [Lisensi ikon Lucide](public/LUCIDE-LICENSE.txt)
