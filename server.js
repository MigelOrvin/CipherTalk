
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");

const { DatabaseSync } = require("node:sqlite");
const { WebSocketServer } = require("ws");

const {
  randomBytes,
  argon2,
  createPublicKey,
  verify,
  timingSafeEqual,
} = require("node:crypto");

// Mengubah Argon2 menjadi fungsi asynchronous
const derive = require("node:util").promisify(argon2);

process.chdir(__dirname);

// Konfigurasi alamat dan port server
const port = Number(process.env.PORT || 3030),
  host = "127.0.0.1:" + port;

// Generate token acak untuk salt, session, dan monitor
const token = () => randomBytes(24).toString("hex"),
  admin = token();

// Membuat folder dan database SQLite
fs.mkdirSync("data", { recursive: true });

const db = new DatabaseSync("data/chat.sqlite");

// Membuat tabel pengguna dan pesan jika belum tersedia
db.exec(`
  PRAGMA foreign_keys=ON;

  CREATE TABLE IF NOT EXISTS users(
    name TEXT PRIMARY KEY,
    salt TEXT NOT NULL,
    hash TEXT NOT NULL,
    enc TEXT NOT NULL,
    sig TEXT NOT NULL,
    created INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages(
    id INTEGER PRIMARY KEY,
    sender TEXT REFERENCES users(name),
    recipient TEXT REFERENCES users(name),
    mid TEXT UNIQUE NOT NULL,
    iv TEXT NOT NULL,
    cipher TEXT NOT NULL,
    own TEXT NOT NULL,
    peer TEXT NOT NULL,
    signature TEXT NOT NULL,
    ts INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS conversation
  ON messages(sender,recipient,id);
`);

// Menyiapkan query database
const sql = (q) => db.prepare(q);

// Menyimpan session, koneksi WebSocket, dan percobaan autentikasi
const sessions = new Map(),
  sockets = new Set(),
  attempts = [];

// Mengubah public key Base64 menjadi objek public key
const publicKey = (s) =>
  createPublicKey({
    key: Buffer.from(s, "base64"),
    format: "der",
    type: "spki",
  });

// Memastikan format Base64 dan ukuran data sesuai
const valid = (s, n) =>
  typeof s === "string" &&
  Buffer.from(s, "base64").length === n &&
  Buffer.from(s, "base64").toString("base64") === s;

// Mengecek apakah pengguna sedang online
const online = (n) =>
  [...sockets].some((s) => s.user === n);

// Mengirim notifikasi refresh kepada pengguna
function notify(...names) {
  for (const s of sockets) {
    if (!names.length || names.includes(s.user))
      s.send("refresh");
  }
}

// Menghapus session dan menutup koneksi WebSocket
function drop(id) {
  sessions.delete(id);

  for (const s of sockets) {
    if (s.sid === id) s.close(4001);
  }
}

// Mengecek session yang sudah kedaluwarsa setiap 30 detik
setInterval(() => {
  for (const [id, v] of sessions) {
    if (v.until < Date.now()) drop(id);
  }
}, 30000).unref();

// Mengambil dan memvalidasi session dari cookie
function session(req) {
  const id = req.headers.cookie?.match(
    /(?:^|; *)ct=([a-f0-9]{48})(?:;|$)/,
  )?.[1];

  const s = sessions.get(id);

  if (s?.until > Date.now())
    return { id, name: s.name };
}

// Daftar file yang dapat diakses melalui browser
const files = {
  "/": "index.html",
  "/monitor": "monitor.html",
  "/style.css": "style.css",
  "/app.js": "app.js",
  "/crypto.js": "crypto.js",
  "/monitor.js": "monitor.js",
  "/sky.svg": "sky.svg",
  "/icons.js": "icons.js",
};

// Menangani request HTTP dari client
const server = http.createServer(async (req, res) => {
  // Security header untuk browser
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  res.setHeader(
    "Content-Security-Policy",
    `default-src 'self'; connect-src 'self' ws://${host}; frame-ancestors 'none'; object-src 'none'; base-uri 'none'`,
  );

  // Mengirim response dalam format JSON
  const send = (data, status = 200) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
    });

    res.end(JSON.stringify(data));
  };

  // Mengirim response jika terjadi kesalahan
  const fail = (
    error = "Permintaan tidak valid.",
    status = 400,
  ) => send({ error }, status);

  try {
    // Memastikan request menggunakan alamat server yang sesuai
    if (req.headers.host !== host)
      return fail("Gunakan alamat 127.0.0.1.", 403);

    const url = req.url;

    // Menampilkan file HTML, CSS, JavaScript, dan SVG
    if (req.method === "GET" && Object.hasOwn(files, url)) {
      const file = files[url];

      res.setHeader(
        "Content-Type",
        {
          html: "text/html",
          css: "text/css",
          js: "text/javascript",
          svg: "image/svg+xml",
        }[file.split(".").pop()] + "; charset=utf-8",
      );

      return res.end(
        fs.readFileSync(path.join("public", file)),
      );
    }

    // Memvalidasi method, origin, dan content type request
    if (
      req.method !== "POST" ||
      req.headers.origin !== "http://" + host ||
      req.headers["content-type"] !== "application/json"
    )
      return fail("Ditolak", 403);

    // Membaca request body dan membatasi ukurannya
    let raw = "";

    req.setEncoding("utf8");

    for await (const chunk of req) {
      raw += chunk;

      if (raw.length > 30000) return fail();
    }

    const b = JSON.parse(raw),
      me = session(req);

    // Mengambil data statistik untuk halaman monitor
    if (url === "/stats") {
      if (b.token !== admin)
        return fail(
          "Kode monitor salah. Lihat terminal server.",
          403,
        );

      return send({
        users: sql("SELECT count(*) n FROM users").get().n,

        online: new Set(
          [...sockets].map((s) => s.user),
        ).size,

        count: sql("SELECT count(*) n FROM messages").get().n,

        rows: sql(
          `SELECT id,sender,recipient,ts,iv,cipher
           FROM messages
           ORDER BY id DESC LIMIT 40`,
        ).all(),
      });
    }

    // Menangani registrasi dan login pengguna
    if (url === "/register" || url === "/login") {
      const { name, password, enc, sig } = b;

      // Validasi username dan panjang password
      if (
        typeof name !== "string" ||
        !/^[a-z0-9_]{3,20}$/.test(name) ||
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 128
      )
        return fail(
          "Nama 3–20 karakter dan kata sandi 8–128 karakter.",
        );

      // Membatasi percobaan autentikasi dalam satu menit
      while (
        attempts.length &&
        attempts[0] < Date.now() - 60000
      )
        attempts.shift();

      if (attempts.length >= 15)
        return fail(
          "Tunggu satu menit sebelum mencoba lagi.",
          429,
        );

      attempts.push(Date.now());

      // Mencari akun dan mengambil salt yang tersimpan
      const user = sql(
        "SELECT * FROM users WHERE name=?",
      ).get(name);

      // Generate salt baru jika akun belum terdaftar
      const salt = user?.salt || token();

      // Hash password menggunakan Argon2id
      const hash = await derive("argon2id", {
        message: Buffer.from(password),
        nonce: Buffer.from(salt, "hex"),
        parallelism: 1,
        memory: 65536,
        passes: 3,
        tagLength: 32,
      });

      // Registrasi akun baru
      if (url === "/register") {
        if (user)
          return fail("Nama pengguna sudah dipakai.");

        // Membaca public key enkripsi dan tanda tangan
        const rsa = publicKey(enc),
          ec = publicKey(sig);

        // Memastikan public key menggunakan RSA 3072-bit
        // dan elliptic curve P-256
        if (
          rsa.asymmetricKeyType !== "rsa" ||
          rsa.asymmetricKeyDetails.modulusLength !== 3072 ||
          ec.asymmetricKeyDetails.namedCurve !== "prime256v1"
        )
          return fail();

        // Menyimpan akun, hash password, salt, dan public key
        sql("INSERT INTO users VALUES(?,?,?,?,?,?)").run(
          name,
          salt,
          hash.toString("hex"),
          enc,
          sig,
          Date.now(),
        );

        notify();
      } else {
        // Membandingkan hash password saat login
        if (
          !user ||
          !timingSafeEqual(
            hash,
            Buffer.from(user.hash, "hex"),
          )
        )
          return fail("Nama atau kata sandi salah.", 401);

        // Memastikan public key sesuai dengan akun terdaftar
        if (user.enc !== enc || user.sig !== sig)
          return fail(
            "Gunakan profil browser saat mendaftar.",
          );
      }

      // Menghapus session sebelumnya jika masih ada
      if (me) drop(me.id);

      // Membuat session baru dengan masa berlaku 8 jam
      const id = token();

      sessions.set(id, {
        name,
        until: Date.now() + 28800000,
      });

      // Menyimpan token session ke dalam cookie
      res.setHeader(
        "Set-Cookie",
        "ct=" +
          id +
          "; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800",
      );

      return send({ name });
    }

    // Memastikan pengguna sudah login
    if (!me)
      return fail("Silakan masuk kembali.", 401);

    // Logout dan menghapus session pengguna
    if (url === "/logout") {
      drop(me.id);

      return send({});
    }

    const name = me.name;

    // Mengambil daftar pengguna, public key, dan status online
    if (url === "/state")
      return send({
        name,

        users: sql(
          "SELECT name,enc,sig FROM users ORDER BY name",
        )
          .all()
          .map((u) => ({
            ...u,
            online: online(u.name),
          })),
      });

    // Mengambil 100 pesan terakhir dalam percakapan
    if (url === "/history")
      return send(
        sql(
          `SELECT * FROM messages
           WHERE (sender=? AND recipient=?)
           OR (recipient=? AND sender=?)
           ORDER BY id DESC LIMIT 100`,
        )
          .all(name, b.peer, name, b.peer)
          .reverse(),
      );

    // Menerima pesan terenkripsi dari client
    if (url === "/send") {
      const {
        recipient,
        mid,
        iv,
        cipher,
        own,
        peer,
        signature,
      } = b;

      // Validasi penerima dan ukuran komponen pesan
      if (
        recipient === name ||
        !valid(mid, 16) ||
        !valid(iv, 12) ||
        !valid(own, 384) ||
        !valid(peer, 384) ||
        !valid(signature, 64) ||
        typeof cipher !== "string"
      )
        return fail();

      // Memastikan ukuran dan format ciphertext sesuai
      const n = Buffer.from(cipher, "base64").length;

      if (n < 17 || n > 4112 || !valid(cipher, n))
        return fail();

      // Menyusun kembali data yang ditandatangani oleh pengirim
      const data = JSON.stringify([
        "CT1",
        name,
        recipient,
        mid,
        iv,
        cipher,
        own,
        peer,
      ]);

      // Verifikasi tanda tangan digital menggunakan
      // public key pengirim dan SHA-256
      if (
        !verify(
          "sha256",
          Buffer.from(data),
          {
            key: publicKey(
              sql(
                "SELECT sig FROM users WHERE name=?",
              ).get(name).sig,
            ),
            dsaEncoding: "ieee-p1363",
          },
          Buffer.from(signature, "base64"),
        )
      )
        return fail("Tanda tangan tidak valid.");

      // Menyimpan ciphertext dan komponen kriptografi
      // tanpa mendekripsi isi pesan
      sql(
        `INSERT INTO messages(
          sender,recipient,mid,iv,cipher,own,peer,signature,ts
        ) VALUES(?,?,?,?,?,?,?,?,?)`,
      ).run(
        name,
        recipient,
        mid,
        iv,
        cipher,
        own,
        peer,
        signature,
        Date.now(),
      );

      // Memberi notifikasi kepada pengirim dan penerima
      notify(name, recipient);

      return send({ ok: true });
    }

    // Response jika endpoint tidak ditemukan
    fail("Tidak ditemukan", 404);
  } catch {
    fail();
  }
});

// Membuat WebSocket untuk pembaruan chat secara real-time
const wss = new WebSocketServer({
  noServer: true,
  maxPayload: 256,
});

// Menangani perpindahan koneksi HTTP ke WebSocket
server.on("upgrade", (req, socket, head) => {
  const me = session(req);

  // Memvalidasi alamat, origin, dan session WebSocket
  if (
    req.url !== "/live" ||
    req.headers.host !== host ||
    req.headers.origin !== "http://" + host ||
    !me
  )
    return socket.destroy();

  // Menyimpan koneksi pengguna yang berhasil terhubung
  wss.handleUpgrade(req, socket, head, (s) => {
    s.user = me.name;
    s.sid = me.id;

    sockets.add(s);

    notify();

    // Menutup koneksi jika terjadi error
    s.on("error", () => s.terminate());

    // Memperbarui status online ketika pengguna terputus
    s.on("close", () => {
      sockets.delete(s);

      notify();
    });
  });
});

// Menjalankan server dan menampilkan kode akses monitor
server.listen(port, "127.0.0.1", () =>
  console.log(
    "Chat    http://" +
      host +
      "\nMonitor http://" +
      host +
      "/monitor\nKode monitor  " +
      admin,
  ),
);
