
// Web Crypto API untuk operasi kriptografi di browser
const sub = crypto.subtle;

// Konfigurasi algoritma kriptografi
const rsa = { name: "RSA-OAEP", hash: "SHA-256" },
  ec = { name: "ECDSA", namedCurve: "P-256" },
  sign = { name: "ECDSA", hash: "SHA-256" };

// Mengubah string menjadi byte UTF-8
const bytes = (s) => new TextEncoder().encode(s);

// Mengubah byte menjadi string Base64
const b64 = (a) => btoa(String.fromCharCode(...new Uint8Array(a)));

// Mengubah Base64 kembali menjadi byte
const un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// Menghasilkan byte acak secara kriptografis
const random = (n) => crypto.getRandomValues(new Uint8Array(n));

// Mengekspor public key ke format SPKI dalam Base64
const spki = async (k) => b64(await sub.exportKey("spki", k));

// Membuat pasangan kunci RSA dan ECDSA
export async function generate() {
  // RSA 3072-bit untuk enkripsi dan dekripsi kunci AES
  const r = await sub.generateKey(
    {
      ...rsa,
      modulusLength: 3072,
      publicExponent: new Uint8Array([1, 0, 1]),
    },
    false,
    ["encrypt", "decrypt"],
  );

  // ECDSA P-256 untuk tanda tangan digital
  const e = await sub.generateKey(
    ec,
    false,
    ["sign", "verify"],
  );

  // Private key disimpan sebagai CryptoKey yang tidak dapat diekspor
  // Public key diubah ke Base64 agar dapat dikirim ke server
  return {
    decrypt: r.privateKey,
    sign: e.privateKey,
    enc: await spki(r.publicKey),
    sig: await spki(e.publicKey),
  };
}

// Menyimpan dan mengambil kunci pengguna melalui IndexedDB
export function vault(name, value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("ciphertalk", 1);

    // Membuat object store saat database pertama kali dibuat
    open.onupgradeneeded = () =>
      open.result.createObjectStore("keys");

    open.onerror = () => reject(open.error);

    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction(
          "keys",
          value ? "readwrite" : "readonly",
        ),
        store = tx.objectStore("keys");

      // Menyimpan kunci baru atau mengambil kunci yang sudah ada
      const req = value
        ? store.put(value, name)
        : store.get(name);

      tx.oncomplete = () => {
        db.close();
        resolve(req.result);
      };

      tx.onabort = () => reject(tx.error);
    };
  });
}

// Membuat fingerprint berdasarkan username dan kedua public key
export async function fingerprint(user) {
  const digest = await sub.digest(
    "SHA-256",
    bytes(JSON.stringify([user.name, user.enc, user.sig])),
  );

  // Mengubah hasil hash ke hexadecimal agar mudah dibandingkan
  return Array.from(new Uint8Array(digest), (v) =>
    v.toString(16).padStart(2, "0"),
  )
    .join("")
    .toUpperCase()
    .match(/.{4}/g)
    .join(" ");
}

// Menyusun metadata pesan yang digunakan sebagai AAD
const header = (m) => [
  "CT1",
  m.sender,
  m.recipient,
  m.mid,
];

// Menyusun seluruh komponen pesan yang akan ditandatangani
const signed = (m) =>
  bytes(
    JSON.stringify([
      ...header(m),
      m.iv,
      m.cipher,
      m.own,
      m.peer,
    ]),
  );

// Mengenkripsi kunci AES menggunakan public key RSA pengguna
async function wrap(user, raw) {
  const key = await sub.importKey(
    "spki",
    un(user.enc),
    rsa,
    false,
    ["encrypt"],
  );

  return b64(
    await sub.encrypt({ name: rsa.name }, key, raw),
  );
}

// Mengenkripsi pesan sebelum dikirim ke server
export async function encrypt(text, self, other, keys) {
  // Generate kunci AES 256-bit dan nonce 96-bit untuk setiap pesan
  const raw = random(32),
    iv = random(12);

  // Mengubah byte acak menjadi kunci AES-GCM
  const key = await sub.importKey(
    "raw",
    raw,
    "AES-GCM",
    false,
    ["encrypt"],
  );

  // Menyiapkan identitas dan metadata pesan
  const m = {
    sender: self.name,
    recipient: other.name,
    mid: b64(random(16)),
    iv: b64(iv),
  };

  // Enkripsi plaintext menggunakan AES-256-GCM
  // Metadata pesan digunakan sebagai additional authenticated data
  m.cipher = b64(
    await sub.encrypt(
      {
        name: "AES-GCM",
        iv,
        additionalData: bytes(JSON.stringify(header(m))),
      },
      key,
      bytes(text),
    ),
  );

  // Enkripsi kunci AES dengan public key RSA pengirim
  m.own = await wrap(self, raw);

  // Enkripsi kunci AES dengan public key RSA penerima
  m.peer = await wrap(other, raw);

  // Mengosongkan byte kunci AES asli dari buffer
  raw.fill(0);

  // Membuat tanda tangan digital menggunakan private key ECDSA
  m.signature = b64(
    await sub.sign(sign, keys.sign, signed(m)),
  );

  return m;
}

// Memverifikasi dan mendekripsi pesan dari server
export async function decrypt(m, self, other, keys) {
  // Menentukan apakah pesan berasal dari akun sendiri
  const mine = m.sender === self.name;

  // Mengambil public key ECDSA milik pengirim pesan
  const pub = await sub.importKey(
    "spki",
    un((mine ? self : other).sig),
    ec,
    false,
    ["verify"],
  );

  // Memverifikasi tanda tangan sebelum melakukan dekripsi
  if (!(await sub.verify(sign, pub, un(m.signature), signed(m))))
    throw Error("Tanda tangan tidak valid");

  // Dekripsi kunci AES menggunakan private key RSA
  // Pesan sendiri menggunakan own, pesan masuk menggunakan peer
  const raw = await sub.decrypt(
    { name: rsa.name },
    keys.decrypt,
    un(mine ? m.own : m.peer),
  );

  // Mengubah hasil dekripsi RSA menjadi kunci AES
  const key = await sub.importKey(
    "raw",
    raw,
    "AES-GCM",
    false,
    ["decrypt"],
  );

  // Dekripsi ciphertext dan validasi authentication tag
  const plain = await sub.decrypt(
    {
      name: "AES-GCM",
      iv: un(m.iv),
      additionalData: bytes(JSON.stringify(header(m))),
    },
    key,
    un(m.cipher),
  );

  // Mengubah hasil dekripsi kembali menjadi plaintext
  return new TextDecoder().decode(plain);
}
