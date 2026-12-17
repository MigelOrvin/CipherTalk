
import { api, $, node, time, icon } from "./icons.js";
import { generate, vault, encrypt, decrypt, fingerprint } from "./crypto.js";

// Menyimpan state aplikasi
let registering = false,
  keys,
  self,
  other,
  people = [],
  socket,
  seq = 0,
  stopped = false,
  selected,
  trustKey,
  pair;

// Menampilkan pesan error
const errors = (e) => ($("alert").textContent = e.message);

// Mengubah tampilan antara login dan registrasi
function mode(v) {
  registering = v;

  $("register").classList.toggle("active", v);
  $("login").classList.toggle("active", !v);

  $("welcome").textContent = v
    ? "Buat akun"
    : "Selamat datang";

  $("intro").textContent = v
    ? "Browser ini akan membuat kunci untuk akunmu."
    : "Masuk dari profil browser tempat kamu mendaftar.";

  $("action").textContent = v
    ? "Daftar dan buat kunci"
    : "Masuk";

  $("pass").autocomplete = v
    ? "new-password"
    : "current-password";

  $("warning").textContent = "";
}

// Memilih mode autentikasi
$("register").onclick = () => mode(true);
$("login").onclick = () => mode(false);

// Menampilkan atau menyembunyikan password
$("show").onclick = () => {
  const hidden = $("pass").type === "password";

  $("pass").type = hidden ? "text" : "password";
  $("show").replaceChildren(icon(hidden ? "hidden" : "eye"));

  $("show").ariaLabel = hidden
    ? "Sembunyikan kata sandi"
    : "Tampilkan kata sandi";
};

// Menangani registrasi dan login
$("access").onsubmit = async (e) => {
  e.preventDefault();

  const name = $("user").value.toLowerCase(),
    password = $("pass").value;

  // Menonaktifkan form selama proses autentikasi
  const busy = (v) => {
    for (const el of e.target.elements) {
      el.disabled = v;
    }
  };

  busy(true);

  $("warning").textContent = "";

  $("action").textContent = registering
    ? "Menyiapkan kunci…"
    : "Memeriksa akun…";

  try {
    // Mengambil pasangan kunci dari penyimpanan lokal browser
    keys = await vault(name);

    // Login membutuhkan kunci yang dibuat saat registrasi
    if (!keys && !registering)
      throw Error(
        "Kunci tidak ditemukan. Gunakan profil browser saat mendaftar.",
      );

    // Generate pasangan kunci jika belum tersedia
    if (!keys) {
      keys = await generate();

      // Menyimpan kunci di browser
      await vault(name, keys);
    }

    // Mengirim username, password, dan public key ke server
    await api(registering ? "register" : "login", {
      name,
      password,
      enc: keys.enc,
      sig: keys.sig,
    });

    // Menampilkan halaman chat setelah autentikasi berhasil
    $("pass").value = "";
    $("auth").hidden = true;
    $("workspace").hidden = false;
    $("avatar").textContent = name[0].toUpperCase();
    $("myname").textContent = name;

    connect();
  } catch (err) {
    mode(registering);
    $("warning").textContent = err.message;
  } finally {
    busy(false);
  }
};

// Logout dan mengakhiri session
$("logout").onclick = async () => {
  stopped = true;

  await api("logout").catch(() => {});

  location.reload();
};

// Membuka koneksi WebSocket ke server
function connect() {
  socket = new WebSocket("ws://" + location.host + "/live");

  socket.onopen = () => {
    $("network").textContent = "Terhubung";
  };

  // Memperbarui chat ketika menerima notifikasi dari server
  socket.onmessage = () => refresh().catch(errors);

  // Menyambungkan ulang koneksi jika terputus
  socket.onclose = (e) => {
    if (stopped) return;

    if (e.code === 4001) return location.reload();

    $("network").textContent = "Menyambung ulang…";

    setTimeout(connect, 2200);
  };
}

// Menampilkan daftar kontak dan status online
function contacts() {
  const box = $("contacts");

  box.replaceChildren();

  // Memfilter kontak berdasarkan pencarian
  for (const u of people.filter((u) =>
    u.name.includes($("search").value.toLowerCase()),
  )) {
    const b = node(
      "button",
      "contact" + (u.name === other?.name ? " current" : ""),
    );

    const desc = node("div", "");

    desc.append(
      node("b", "", u.name),
      node(
        "small",
        u.online ? "live" : "",
        u.online ? "Online" : "Offline",
      ),
    );

    b.append(
      node("span", "avatar", u.name[0].toUpperCase()),
      desc,
    );

    // Membuka percakapan dengan kontak yang dipilih
    b.onclick = () => {
      choose(u);
      refresh().catch(errors);
    };

    box.append(b);
  }

  if (!box.childElementCount)
    box.append(
      node(
        "p",
        "fine",
        people.length
          ? "Kontak tidak ditemukan."
          : "Belum ada pengguna lain.",
      ),
    );
}

// Memperbarui hasil pencarian kontak
$("search").oninput = contacts;

// Membuka percakapan dengan pengguna lain
function choose(u) {
  other = u;
  selected = null;
  pair = null;

  // Membersihkan tampilan percakapan sebelumnya
  $("details").replaceChildren();
  $("messages").replaceChildren();
  $("draft").value = "";
  $("alert").textContent = "";

  $("workspace").classList.add("inroom");
  $("thread").hidden = false;
  $("empty").hidden = true;

  $("initial").textContent = u.name[0].toUpperCase();
  $("peer").textContent = u.name;
  $("inspector").hidden = false;

  contacts();
}

// Menampilkan ciphertext dan nonce dari pesan yang dipilih
function show(m) {
  selected = m.id;

  for (const el of document.querySelectorAll(".bubble")) {
    el.classList.toggle(
      "chosen",
      el.dataset.id === String(m.id),
    );
  }

  $("details").replaceChildren(
    node("small", "", "Ciphertext + tag · #" + m.id),
    node("code", "", m.cipher),
    node("small", "", "Nonce"),
    node("code", "", m.iv),
  );
}

// Mengecek status verifikasi fingerprint
function trustLabel() {
  const prior = localStorage.getItem(trustKey);

  $("trust").textContent =
    prior === pair
      ? "Batalkan verifikasi"
      : prior
        ? "Kunci berubah · cek ulang"
        : "Kode sudah cocok";
}

// Menyimpan atau membatalkan verifikasi fingerprint
$("trust").onclick = () => {
  if (!pair) return;

  if (localStorage.getItem(trustKey) === pair)
    localStorage.removeItem(trustKey);
  else localStorage.setItem(trustKey, pair);

  trustLabel();
};

// Memperbarui kontak, public key, dan riwayat percakapan
async function refresh() {
  const version = ++seq;
  const state = await api("state");

  // Mengabaikan response lama jika ada request yang lebih baru
  if (version !== seq) return;

  self = state.users.find((u) => u.name === state.name);

  // Memastikan akun dan public key sesuai dengan kunci lokal
  if (
    self.name !== $("myname").textContent ||
    self.enc !== keys.enc ||
    self.sig !== keys.sig
  )
    return location.reload();

  // Mengambil daftar pengguna selain akun sendiri
  people = state.users.filter((u) => u !== self);

  if (!other && people.length && innerWidth > 740)
    choose(people[0]);

  contacts();

  if (!other) return;

  const contact = people.find((u) => u.name === other.name);

  // Mendeteksi perubahan public key milik kontak
  if (!contact || other.enc !== contact.enc || other.sig !== contact.sig) {
    $("send").disabled = true;

    throw Error(
      "Kunci kontak berubah. Masuk kembali dan periksa sidik jari.",
    );
  }

  // Memperbarui status online kontak
  $("presence").textContent = contact.online
    ? "Online"
    : "Offline";

  $("presence").className = contact.online ? "live" : "";

  // Menghitung fingerprint dan mengambil riwayat pesan
  const [a, b, list] = await Promise.all([
    fingerprint(self),
    fingerprint(other),
    api("history", { peer: other.name }),
  ]);

  if (version !== seq) return;

  // Membuat identitas verifikasi untuk setiap pasangan pengguna
  trustKey = "trust:" + self.name + ":" + other.name;
  pair = a + b;

  // Menampilkan fingerprint kedua pengguna
  $("prints").replaceChildren(
    node("b", "", self.name),
    node("code", "", a),
    node("b", "", other.name),
    node("code", "", b),
  );

  trustLabel();

  // Menyiapkan tampilan riwayat pesan
  const box = $("messages"),
    frag = document.createDocumentFragment();

  const notice = node(
    "small",
    "notice",
    "Terenkripsi end-to-end",
  );

  notice.prepend(icon("lock"));
  frag.append(notice);

  if (!list.length)
    frag.append(
      node(
        "p",
        "fine",
        "Belum ada pesan. Sapa " + other.name + " untuk memulai.",
      ),
    );

  let lastDate = "",
    last;

  // Memproses setiap pesan yang diterima dari server
  for (const m of list) {
    let text;

    try {
      // Verifikasi dan dekripsi pesan menggunakan kunci lokal
      text = await decrypt(m, self, other, keys);
    } catch {
      frag.append(
        node(
          "p",
          "error",
          "Pesan #" + m.id + " gagal diverifikasi.",
        ),
      );

      continue;
    }

    if (version !== seq) return;

    // Mengelompokkan pesan berdasarkan tanggal
    const date = new Date(m.ts).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    if (date !== lastDate)
      frag.append(node("small", "date", date));

    lastDate = date;

    // Membedakan pesan sendiri dan pesan dari kontak
    const mine = m.sender === self.name,
      el = node("button", "bubble" + (mine ? " mine" : ""));

    el.dataset.id = m.id;
    el.title = "Periksa pesan #" + m.id;

    const stamp = node("small", "", time(m.ts));

    stamp.append(icon("lock"));

    // Menampilkan plaintext hasil dekripsi
    el.append(node("span", "", text), stamp);

    // Membuka detail enkripsi dari pesan yang dipilih
    el.onclick = () => {
      show(m);

      $("inspector").hidden = false;
      $("workspace").classList.add("inspect");
    };

    frag.append(el);

    last = m;
  }

  // Menjaga posisi scroll saat percakapan diperbarui
  const follow =
    box.scrollHeight - box.scrollTop - box.clientHeight < 80 ||
    !selected;

  box.replaceChildren(frag);

  if (last)
    show(list.find((m) => m.id === selected) || last);

  if (follow)
    box.scrollTop = box.scrollHeight;
}

// Kembali ke daftar kontak
$("back").onclick = () =>
  $("workspace").classList.remove("inroom", "inspect");

// Menutup panel detail enkripsi
$("close").onclick = () => {
  $("workspace").classList.remove("inspect");
  $("inspector").hidden = true;
};

// Membuka panel detail enkripsi
$("inspect").onclick = () => {
  $("inspector").hidden = false;
  $("workspace").classList.add("inspect");
};

// Mengirim pesan dengan Enter dan baris baru dengan Shift + Enter
$("draft").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();

    if (!$("send").disabled)
      $("composer").requestSubmit();
  }
};

// Menangani proses pengiriman pesan
$("composer").onsubmit = async (e) => {
  e.preventDefault();

  const text = $("draft").value,
    target = other;

  // Mencegah pengiriman pesan kosong
  if (!text.trim() || $("send").disabled) return;

  $("alert").textContent = "";

  // Membatasi ukuran plaintext hingga 4096 byte
  if (new TextEncoder().encode(text).length > 4096)
    return errors(Error("Maksimal 4096 byte."));

  // Memastikan fingerprint kontak sudah tersedia
  if (!pair || trustKey !== "trust:" + self.name + ":" + target.name)
    return errors(Error("Tunggu sampai kunci siap."));

  // Mencegah pengiriman jika fingerprint terverifikasi berubah
  if (
    localStorage.getItem(trustKey) &&
    localStorage.getItem(trustKey) !== pair
  )
    return errors(Error("Kunci berubah. Periksa sidik jari."));

  $("send").disabled = true;

  try {
    // Enkripsi pesan sebelum dikirim ke server
    await api("send", await encrypt(text, self, target, keys));

    // Memperbarui percakapan setelah pesan berhasil dikirim
    if (other === target) {
      if ($("draft").value === text)
        $("draft").value = "";

      selected = null;

      await refresh();

      $("draft").focus();
    }
  } catch (err) {
    errors(err);
  } finally {
    $("send").disabled = false;
  }
};
