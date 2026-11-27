# 💌 marmir_life — Mario & Miranda

Album kenangan pacaran digital: foto, cerita, dan lagu Spotify untuk tiap momen.
Dibangun dengan **React 19 + Vite 7 + Tailwind CSS 4 + TypeScript**; data tersimpan di
`localStorage` (tanpa server). Foto contoh dari Pexels.

> **Kisah cinta Mario & Miranda** — dari genggaman pertama di bawah senja, cafe tempat
> jatuh cinta, sampai anniversary dan jalan-jalan bersama.

---

## 🔒 Kunci akses (baru)

| Siapa | Boleh melakukan |
| --- | --- |
| **Tamu** (belum login) | Melihat galeri, soundtrack, statistik, lightbox, bioskop, membagikan & mengunduh kartu polaroid, memakai pencarian/filter, mengganti tema tampilan. |
| **Admin** (setelah login) | Semua di atas **+** tambah/ubah/hapus kenangan, unggah banyak foto, favorit, ubah lagu tema, pengaturan album, impor/ekspor, reset. |

- Tombol tambah, hapus, dan favorit **disembunyikan atau berlabel 🔒** untuk tamu.
- Menekan tombol terkunci akan membuka **panel login** dengan penjelasan.
- Pengamanan berlapis: tombol UI *dan* fungsi di `store.ts` menolak aksi bila sesi admin tidak aktif.
- Sesi memakai `sessionStorage` — tertutup saat tab ditutup. Sinkron antar-komponen lewat event
  `kenangan:auth`.

## ✨ Fitur

🌙 Mode terang/gelap/otomatis · 🎧 Soundtrack Kenangan · 🕰️ Kenangan Hari Ini
· 🎬 Mode Bioskop · 🖼️ Kartu polaroid siap dibagikan · ↩️ Urungkan · 🧩 Multi-unggah & impor gabungkan
· 💞 Penghitung hari bersama · 🖋️ Identitas album & tanggal jadian bisa diatur · ⌨️ Pintasan keyboard
(`/` cari · `C` bioskop · `S` acak · `T` tema · `N` tambah · `H` hari ini).

## 🚀 Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil satu file: dist/index.html
npm run preview
```

Build memakai `vite-plugin-singlefile` → seluruh aplikasi menjadi **satu file HTML**.

## 🔐 Admin

- Klik **🔒 Masuk Admin** → kata sandi bawaan **`admin123`**.
- Ganti sandi di **Admin → 🎨 Album → Ganti Kata Sandi** (disimpan sebagai hash di browser).
- Catatan: pengamanan sisi klien mencegah iseng, **bukan** keamanan sungguhan. Untuk keamanan
  nyata, gunakan server + autentikasi.

## 📂 Struktur

```
src/
├── App.tsx                  # Halaman utama + logika kunci akses
├── store.ts                 # State, persistensi, undo, dan guard admin
├── data.ts                  # Tipe kategori, foto contoh, kutipan, helper tanggal
├── hooks/
│   ├── useIsAdmin.ts        # Status admin reaktif
│   └── usePreviewPlayer.ts  # Pemutar pratinjau 30 detik (iTunes + oEmbed)
├── components/
│   ├── AdminPanel.tsx       # Panel admin (foto, musik, album, data)
│   ├── MemoryFormModal.tsx  # Form tambah/ubah + multi-upload + Spotify
│   ├── PhotoCard.tsx        # Kartu polaroid (favorit/hapus hanya admin)
│   ├── Lightbox.tsx         # Penampil foto layar penuh
│   ├── Cinema.tsx           # Slideshow "Bioskop"
│   ├── Soundtrack.tsx       # Bagian daftar lagu
│   ├── OnThisDay.tsx        # Panel kenangan hari ini
│   ├── SpotifyEmbed.tsx     # Iframe Spotify (dengan fallback aman)
│   └── PreviewPlayer.tsx    # Kartu pemutar pratinjau bersuara
└── utils/
    ├── lock.ts              # Kunci sesi admin + event
    ├── spotify.ts           # Parser link Spotify + saran lagu
    ├── shareCard.ts         # Generator kartu polaroid (canvas)
    └── cn.ts                # clsx + tailwind-merge, util umum
```

## 🎧 Pemutar pratinjau (bersuara tanpa login)

Pemutar Spotify resmi sering **tidak berbunyi** karena butuh login/kuki pihak ketiga, dan
diblokir di `file://` maupun iframe pratinjau. Karena itu aplikasi memakai pemutar sendiri:

1. **oEmbed Spotify** → judul, seniman, dan sampul resmi.
2. **iTunes Search API** (CORS terbuka) → berkas pratinjau 30 detik (MP4/AAC), dengan
   pencocokan judul + artis agar tidak salah lagu.
3. Diputar lewat `<audio>` HTML5 — **tanpa akun, tanpa API key, tanpa login**.

Tersedia di bagian **Soundtrack**, di **lightbox** tiap foto, dan di **pemutar lagu tema**
melayang. Jika sebuah lagu (mis. rilisan Indonesia tertentu) tidak punya pratinjau, UI
memberi tahu dengan sopan dan mengarahkan ke Spotify. Pemutar Spotify lengkap tetap tersedia
di dalam bagian **“Pemutar Spotify lengkap ▾”** bagi pengunjung yang sudah login.

## 🎵 Catatan Spotify

Pemutar Spotify **tidak bisa** dimuat bila halaman dibuka dari `file://`, berada di iframe
tersandbox/pratinjau, atau cookie pihak ketiga diblokir — Spotify menampilkan
*“This content is blocked”*. Aplikasi ini mendeteksi kondisi tersebut dan mengganti pemutar
dengan kartu lagu (sampul + judul dari Spotify oEmbed) plus tombol **▶ Putar di Spotify**,
jadi tidak pernah muncul kotak error.

Agar pemutar penuh tampil di dalam halaman, buka lewat alamat **http/https** (bukan file yang
diunduh) dan di luar iframe pratinjau. Semua akses `localStorage`/`sessionStorage` juga
dibungkus penyimpanan aman (`utils/safeStorage.ts`) supaya aplikasi tidak crash di lingkungan
yang memblokir penyimpanan.

## 📝 Catatan

- Foto unggahan dikompresi (maks. 1400 px, JPEG) → batas `localStorage` ±5 MB.
  Lakukan **Admin → 💾 Data & Backup → Export JSON** berkala.
- Font Google (Playfair Display, Caveat, Inter) dari CDN; tanpa internet memakai font cadangan.
