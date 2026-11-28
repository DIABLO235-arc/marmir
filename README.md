# 💌 marmir_life — Mario & Miranda

Album kenangan pacaran digital: foto, cerita, dan lagu Spotify untuk tiap momen.
Dibangun dengan **React 19 + Vite 7 + Tailwind CSS 4 + TypeScript**; data tersimpan di
`localStorage` (tanpa server). Foto contoh dari Pexels.

> **Kisah cinta Mario & Miranda** — dari genggaman pertama di bawah senja, kafe tempat
> jatuh cinta, sampai anniversary dan jalan-jalan bersama.

---

## 🔒 Kunci akses

| Siapa | Boleh melakukan |
| --- | --- |
| **Tamu** (belum login) | Melihat galeri, soundtrack, statistik, lightbox, bioskop, membagikan & mengunduh kartu polaroid, memakai pencarian/filter, mengganti tema tampilan. |
| **Admin** (setelah login) | Semua di atas **+** tambah/ubah/hapus kenangan, unggah banyak foto, favorit, ubah lagu tema, pengaturan album, **atur HTML**, impor/ekspor, reset, ganti kata sandi. |

- Tombol tambah, hapus, dan favorit **berlabel 🔒** untuk tamu.
- Menekan tombol terkunci akan membuka **panel login** dengan penjelasan.
- Pengamanan berlapis: tombol UI *dan* fungsi data di `App.tsx` menolak aksi bila sesi admin tidak aktif.
- Sesi memakai `sessionStorage` — tertutup saat tab ditutup. Sinkron antar-komponen lewat event `marmir:auth`.

## ✨ Fitur

🌙 Mode terang/gelap/otomatis · 🎧 Soundtrack Kenangan (pratinjau 30 detik bersuara) ·
🕰️ Kenangan Hari Ini · 🎬 Mode Bioskop · 🖼️ Kartu polaroid siap dibagikan ·
↩️ Urungkan hapus · 🧩 Multi-unggah & impor gabungkan · 💞 Penghitung hari bersama ·
🖋️ Identitas album, tanggal jadian, warna aksen & kategori bisa diatur ·
🧱 **Tab HTML & Konten** untuk mengatur HTML halaman (Tentang, footer, blok bebas) + unduh file HTML ·
⌨️ Pintasan keyboard (`/` cari · `C` bioskop · `S` acak · `T` tema · `N` tambah).

## 🚀 Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil satu file: dist/index.html
npm run preview
```

Build memakai `vite-plugin-singlefile` → seluruh aplikasi menjadi **satu file HTML**.
Salinan siap bagikan sudah ada di **`marmir_life.html`** (diperbarui setiap build).

## 🔐 Admin

- Klik **🔒 Admin** → kata sandi bawaan **`admin123`**.
- Ganti sandi di **Admin → 🔐 Keamanan** (disimpan sebagai hash SHA-256 di browser).
- Catatan: pengamanan sisi klien mencegah iseng, **bukan** keamanan sungguhan. Untuk keamanan
  nyata, gunakan server + autentikasi.

## ⚙️ Panel Admin (6 tab)

| Tab | Isi |
| --- | --- |
| 🖼️ **Kelola Foto** | Statistik, cari/filter, pilih banyak (tampilkan/sembunyikan/hapus massal), unggulan, tambah/ubah/hapus. |
| ♪ **Musik & Spotify** | Lagu tema album + lagu per foto. |
| 🎨 **Album** | Nama album, pemilik, tanggal jadian, teks hero, kutipan, mode gelap/terang, warna aksen, bagian yang tampil, kategori kustom. |
| 🧱 **HTML & Konten** | **Tempat mengatur HTML**: edit HTML “Tentang”, footer, dan blok HTML bebas dengan pratinjau langsung + tombol **Unduh File HTML Album**. |
| 💾 **Data & Backup** | Export/import JSON (foto + favorit + pengaturan), reset ke data awal. |
| 🔐 **Keamanan** | Ganti/reset kata sandi, info sesi. |

## 📂 Struktur

```
src/
├── App.tsx                  # Halaman utama + kunci akses admin
├── data.ts                  # Tipe, kategori, foto contoh Mario & Miranda, pengaturan bawaan
├── hooks/
│   └── useIsAdmin.ts        # Status admin reaktif
├── components/
│   ├── AdminPanel.tsx       # Panel admin lengkap (6 tab)
│   ├── MemoryFormModal.tsx  # Form tambah/ubah + multi-upload + Spotify
│   ├── PhotoCard.tsx        # Kartu polaroid (favorit/hapus hanya admin)
│   ├── Lightbox.tsx         # Penampil foto layar penuh + bagikan/unduh
│   ├── Cinema.tsx           # Slideshow "Bioskop"
│   ├── Soundtrack.tsx       # Bagian daftar lagu
│   ├── OnThisDay.tsx        # Panel kenangan hari ini
│   ├── SpotifyEmbed.tsx     # Iframe Spotify
│   └── PreviewPlayer.tsx    # Pemutar pratinjau 30 detik (iTunes + oEmbed)
└── utils/
    ├── lock.ts              # Kunci sesi admin + hash kata sandi + event
    ├── safeStorage.ts       # localStorage/sessionStorage aman (anti-crash)
    ├── spotify.ts           # Parser link Spotify + saran lagu
    ├── shareCard.ts         # Generator kartu polaroid (canvas)
    └── cn.ts                # clsx + tailwind-merge
```

## 🎧 Pemutar pratinjau (bersuara tanpa login)

Pemutar Spotify resmi sering **tidak berbunyi** karena butuh login/kuki pihak ketiga, dan
diblokir di `file://` maupun iframe pratinjau. Karena itu bagian **Soundtrack** memakai pemutar sendiri:

1. **oEmbed Spotify** → judul, seniman, dan sampul resmi.
2. **iTunes Search API** (CORS terbuka) → berkas pratinjau 30 detik (MP4/AAC).
3. Diputar lewat `<audio>` HTML5 — **tanpa akun, tanpa API key, tanpa login**.

Jika sebuah lagu tidak punya pratinjau, UI mengarahkan ke Spotify. Pemutar Spotify lengkap
tetap tersedia di bagian **“Pemutar Spotify lengkap ▾”** bagi pengunjung yang sudah login.

## 📝 Catatan

- Foto unggahan dikompresi (maks. 1400 px, JPEG) → batas `localStorage` ±5 MB.
  Lakukan **Admin → 💾 Data & Backup → Export JSON** berkala.
- Font Google (Playfair Display, Caveat, Inter) dari CDN; tanpa internet memakai font cadangan.
- Data lama (`kenangan.*`) otomatis dimigrasi ke kunci baru (`marmir.*`) dan kategori lama
  (Sahabat/Keluarga) dipetakan ke kategori pacaran (Kencan/Momen Manis).
