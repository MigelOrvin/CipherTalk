
import { $, api, node } from "./icons.js";

let token, previous;

// Mengambil dan memperbarui data pada dashboard monitor
async function update() {
  try {
    const s = await api("stats", { token });

    // Menampilkan dashboard setelah token berhasil divalidasi
    $("gate").hidden = true;
    $("dashboard").hidden = false;
    $("exit").hidden = false;
    $("status").textContent = "Terhubung";

    // Menampilkan jumlah pengguna, pengguna online, dan pesan
    for (const k of ["users", "online", "count"]) {
      $(k).textContent = s[k];
    }

    // Memperbarui tabel hanya jika terdapat perubahan data
    if (previous !== JSON.stringify(s.rows)) {
      previous = JSON.stringify(s.rows);

      $("rows").replaceChildren();
      $("none").hidden = !!s.count;

      // Menampilkan daftar pesan yang tersimpan di database
      for (const m of s.rows) {
        const tr = node("tr", "");

        // Menampilkan ID, waktu, pengirim, dan penerima pesan
        for (const x of [
          "#" + m.id,
          new Date(m.ts).toLocaleTimeString("id-ID"),
          m.sender,
          m.recipient,
        ]) {
          tr.append(node("td", "", x));
        }

        const td = node("td", ""),
          d = node("details", "");

        // Menampilkan ciphertext dan nonce tanpa dekripsi
        d.append(
          node("summary", "", m.cipher.slice(0, 26) + "…"),
          node("code", "", m.cipher),
          node("small", "", "Nonce"),
          node("code", "", m.iv),
        );

        td.append(d);
        tr.append(td);

        $("rows").append(tr);
      }
    }

    // Mengambil data terbaru setiap 2 detik
    setTimeout(update, 2000);
  } catch (e) {
    // Kembali ke halaman autentikasi jika terjadi kesalahan
    $("dashboard").hidden = true;
    $("gate").hidden = false;
    $("error").textContent = e.message;

    token = null;
  }
}

// Menangani autentikasi menggunakan kode monitor
$("gate").onsubmit = (e) => {
  e.preventDefault();

  if (token) return;

  token = $("code").value.trim();
  $("code").value = "";

  update();
};

// Keluar dari dashboard monitor
$("exit").onclick = () => location.reload();
