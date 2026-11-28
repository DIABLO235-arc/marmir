/**
 * marmir_life — album kenangan pacaran Mario & Miranda.
 * Tipe data, kategori, foto contoh, dan pengaturan bawaan album.
 */

export type Category = string;

export interface Memory {
  id: string;
  src: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: Category;
  note: string;
  location?: string;
  custom?: boolean;
  /** Link Spotify: lagu / album / playlist, ditempel dari tombol Share di Spotify */
  spotifyUrl?: string;
  /** Jika true, foto disembunyikan dari galeri publik (diatur lewat Admin Panel) */
  hidden?: boolean;
  /** Jika true, foto diprioritaskan tampil di bagian pembuka (hero) */
  featured?: boolean;
}

export const BASE_CATEGORIES: Category[] = ["Kencan", "Liburan", "Perayaan", "Momen Manis"];

export const CATEGORY_EMOJI: Record<string, string> = {
  Kencan: "💕",
  Liburan: "🌴",
  Perayaan: "🎉",
  "Momen Manis": "✨",
  // kategori lama (migrasi data lama)
  Sahabat: "🤝",
  Keluarga: "🏡",
};

export function categoryEmoji(c: string): string {
  return CATEGORY_EMOJI[c] ?? "💕";
}

/** Pemetaan kategori lama → kategori album pacaran. */
const CATEGORY_MIGRATION: Record<string, Category> = {
  Sahabat: "Kencan",
  Keluarga: "Momen Manis",
};

export function migrateCategory(c: string): Category {
  return CATEGORY_MIGRATION[c] ?? c;
}

/* ------------------------------------------------------------------ */
/* Pengaturan album — semuanya bisa diubah dari Admin Panel            */
/* ------------------------------------------------------------------ */

export type ThemeMode = "light" | "dark" | "auto";

export interface AlbumSettings {
  /** Nama album, tampil di navbar & judul halaman */
  albumTitle: string;
  /** Pemilik album */
  owner: string;
  /** Tanggal jadian (YYYY-MM-DD) — dipakai penghitung hari bersama */
  anniversary: string;
  /** Baris tulisan tangan di atas judul hero */
  heroKicker: string;
  /** Judul besar hero */
  heroTitle: string;
  /** Paragraf di bawah judul hero */
  heroSubtitle: string;
  /** Kutipan penutup */
  quote: string;
  quoteAuthor: string;
  /** Judul bagian "Tentang" */
  aboutTitle: string;
  /** Isi bagian "Tentang" — boleh HTML (diatur di tab 🧱 HTML admin) */
  aboutHtml: string;
  /** Teks footer — boleh HTML */
  footerHtml: string;
  /** Blok HTML bebas yang disisipkan sebelum footer (pengumuman, dll) */
  customHtml: string;
  /** Lagu tema album (link Spotify) */
  themeSong: string;
  /** Mode tampilan */
  theme: ThemeMode;
  /** Warna aksen (hex) */
  accent: string;
  /** Tampilkan bagian-bagian ini di halaman publik */
  showSoundtrack: boolean;
  showAbout: boolean;
  showQuote: boolean;
  showStats: boolean;
  /** Kategori tambahan buatan admin */
  customCategories: string[];
}

export const DEFAULT_SETTINGS: AlbumSettings = {
  albumTitle: "marmir_life",
  owner: "Mario & Miranda",
  anniversary: "2023-07-14",
  heroKicker: "setiap foto punya cerita… dan lagunya 🎵",
  heroTitle: "Kisah Cinta Mario & Miranda",
  heroSubtitle:
    "Album kenangan pacaran kami — dari genggaman pertama di bawah senja, kafe tempat jatuh cinta, sampai jalan-jalan berdua. Setiap foto ditemani lagu Spotify. Buka kembali, kenang lagi, dengarkan lagi.",
  quote: "Kita tidak mengingat hari-hari, kita mengingat momen-momen.",
  quoteAuthor: "Cesare Pavese",
  aboutTitle: "Tentang Kami 💌",
  aboutHtml:
    "<p><b>marmir_life</b> adalah album kenangan pacaran <b>Mario &amp; Miranda</b> — tempat kami menyimpan momen-momen kecil yang berarti besar: kencan pertama, tawa yang tak berhenti, perjalanan berdua, sampai perayaan-perayaan kecil yang kami buat sendiri.</p><p>Setiap foto punya lagu Spotify-nya sendiri. Putar, kenang, dan jatuh cinta lagi — seperti pertama kali.</p>",
  footerHtml: "Dibuat dengan ♥ untuk <b>Mario &amp; Miranda</b> · Foto contoh dari Pexels · Musik oleh Spotify",
  customHtml: "",
  themeSong: "https://open.spotify.com/track/1HNkqx9AhdggJJo7PZjNZn",
  theme: "auto",
  accent: "#c8553d",
  showSoundtrack: true,
  showAbout: true,
  showQuote: true,
  showStats: true,
  customCategories: [],
};

export const ACCENTS: { id: string; label: string; value: string }[] = [
  { id: "rose", label: "Merah Mawar", value: "#c8553d" },
  { id: "pink", label: "Pink Cinta", value: "#db2777" },
  { id: "purple", label: "Ungu Senja", value: "#7c3aed" },
  { id: "teal", label: "Toska Laut", value: "#0d9488" },
  { id: "amber", label: "Kuning Madu", value: "#d97706" },
  { id: "blue", label: "Biru Langit", value: "#2563eb" },
];

export const THEME_LABELS: Record<ThemeMode, string> = {
  light: "☀️ Terang",
  dark: "🌙 Gelap",
  auto: "🌓 Otomatis",
};

/* ------------------------------------------------------------------ */
/* Foto contoh — kisah Mario & Miranda                                 */
/* ------------------------------------------------------------------ */

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=900`;

export const INITIAL_MEMORIES: Memory[] = [
  { id: "m1", src: px(1139370), title: "Senja Pertama Bersama", date: "2023-07-14", category: "Kencan", note: "Genggaman pertama Mario & Miranda di bawah senja Bukit Bintang. Sejak hari itu, langit selalu terasa lebih indah.", location: "Bukit Bintang", featured: true, spotifyUrl: "https://open.spotify.com/track/1HNkqx9AhdggJJo7PZjNZn" },
  { id: "m2", src: px(38777025), title: "Pelukan Hangat", date: "2023-12-25", category: "Momen Manis", note: "Pelukan paling hangat di akhir tahun — janji untuk selalu pulang ke satu sama lain.", location: "Rumah", featured: true, spotifyUrl: "https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v" },
  { id: "m3", src: px(38451492), title: "Laguna Biru Kita", date: "2024-03-02", category: "Liburan", note: "Liburan pertama berdua. Miranda bilang airnya biru seperti mata Mario. Mario hanya tertawa.", location: "Pantai Selatan", featured: true, spotifyUrl: "https://open.spotify.com/track/0FDzzruyVECATHXKHFs9eJ" },
  { id: "m4", src: px(8106652), title: "Akhirnya Jadian!", date: "2024-08-20", category: "Perayaan", note: "Hari di mana Mario resmi bilang 'mau jadi pacarku?' — dan Miranda menjawab ya sambil tertawa.", location: "Kafe Senja", featured: true, spotifyUrl: "https://open.spotify.com/track/7qiZfU4dY1lWllzX7mPBI3" },
  { id: "m5", src: px(7148441), title: "Pantai & Cerita Kita", date: "2022-09-10", category: "Liburan", note: "Duduk berdua di menara penjaga pantai, bercerita sampai gelap. Cerita kita tidak pernah habis.", location: "Pantai Kuta" },
  { id: "m6", src: px(13776908), title: "Ciuman Kecil", date: "2022-05-18", category: "Momen Manis", note: "Ciuman kecil di pipi yang berarti segalanya. Kata Miranda, itu momen favoritnya.", location: "Taman Kota", spotifyUrl: "https://open.spotify.com/track/3U4isOIWM3VvDubwSI3y7a" },
  { id: "m7", src: px(16913353), title: "Jalan Berdua", date: "2023-04-08", category: "Liburan", note: "Menyusuri pantai berdua, tanpa tujuan — asal bersama, semua jalan terasa benar.", location: "Lombok" },
  { id: "m8", src: px(7944234), title: "Hujan Konfeti", date: "2024-08-21", category: "Perayaan", note: "Konfeti di mana-mana, senyum di semua wajah — merayakan hari jadi pertama kami.", location: "Aula" },
  { id: "m9", src: px(24513636), title: "Padang Rumput Sore Itu", date: "2024-06-01", category: "Kencan", note: "Sore yang tenang, berbaring di padang rumput sambil menatap awan. Mario bilang awannya berbentuk hati.", location: "Lembang" },
  { id: "m10", src: px(7642040), title: "Di Dekat Jendela", date: "2021-11-03", category: "Momen Manis", note: "Bersama, itulah rumah sebenarnya — bukan tempatnya, tapi orangnya.", location: "Rumah Nenek" },
  { id: "m11", src: px(5769636), title: "Siluet Senja Kita", date: "2023-10-12", category: "Liburan", note: "Berjalan pelan di tepi pantai berdua, dengan gunung di kejauhan dan tangan yang saling menggenggam.", location: "Bali" },
  { id: "m12", src: px(7723815), title: "Tahun Baru Berdua", date: "2025-01-01", category: "Perayaan", note: "Tahun baru, harapan baru — dan satu resolusi yang sama: tetap bersama.", location: "Jakarta" },
  { id: "m13", src: px(7148409), title: "Tawa Lepas", date: "2022-09-11", category: "Kencan", note: "Lelucon Mario yang sebenarnya tidak lucu, tapi Miranda tertawa sampai perut sakit. Itulah cinta.", location: "Pantai Kuta" },
  { id: "m14", src: px(16098554), title: "Surat untuk Miranda", date: "2021-02-14", category: "Momen Manis", note: "Valentine pertama: surat tulisan tangan dari Mario, dibaca Miranda berulang-ulang sampai kertasnya lemas.", location: "Bandung" },
  { id: "m15", src: px(4573065), title: "Van Kuning Road Trip", date: "2024-11-22", category: "Liburan", note: "Road trip impian berdua akhirnya terwujud — playlist Spotify sepanjang jalan, dan Miranda yang selalu jadi DJ.", location: "Pegunungan" },
  { id: "m16", src: px(7723811), title: "Pesta Kecil Kita", date: "2024-08-22", category: "Perayaan", note: "Kartu ucapan dan dekorasi penuh cinta untuk merayakan kami berdua.", location: "Rumah" },
];

/* ------------------------------------------------------------------ */
/* Helper tanggal                                                      */
/* ------------------------------------------------------------------ */

export function formatDate(d: string) {
  try {
    return new Date(d + "T00:00:00").toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return d;
  }
}

/** Jumlah hari sejak tanggal jadian sampai hari ini. */
export function daysTogether(anniversary: string): number | null {
  if (!anniversary) return null;
  const start = new Date(anniversary + "T00:00:00").getTime();
  if (Number.isNaN(start)) return null;
  return Math.max(0, Math.floor((Date.now() - start) / 86400000));
}

/** Kenangan yang terjadi pada tanggal & bulan yang sama (tahun lalu). */
export function onThisDay(memories: Memory[]): Memory[] {
  const now = new Date();
  const mmdd = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return memories.filter((m) => m.date.slice(5) === mmdd && Number(m.date.slice(0, 4)) < now.getFullYear());
}
