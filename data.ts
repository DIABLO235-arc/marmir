export type Category = "Sahabat" | "Keluarga" | "Liburan" | "Perayaan";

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

export const CATEGORIES: Category[] = ["Sahabat", "Keluarga", "Liburan", "Perayaan"];

export const CATEGORY_EMOJI: Record<Category, string> = {
  Sahabat: "🤝",
  Keluarga: "🏡",
  Liburan: "🌴",
  Perayaan: "🎉",
};

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=900`;

export const INITIAL_MEMORIES: Memory[] = [
  { id: "m1", src: px(1139370), title: "Senja Bersama", date: "2023-07-14", category: "Sahabat", note: "Tertawa sampai perut sakit saat matahari terbenam.", location: "Bukit Bintang", featured: true, spotifyUrl: "https://open.spotify.com/track/1HNkqx9AhdggJJo7PZjNZn" },
  { id: "m2", src: px(38777025), title: "Pelukan Hangat", date: "2023-12-25", category: "Keluarga", note: "Momen paling hangat di akhir tahun bersama keluarga.", location: "Rumah", featured: true, spotifyUrl: "https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v" },
  { id: "m3", src: px(38451492), title: "Laguna Biru", date: "2024-03-02", category: "Liburan", note: "Pemandangan dari atas yang tak akan pernah terlupakan.", location: "Pantai Selatan", featured: true, spotifyUrl: "https://open.spotify.com/track/0FDzzruyVECATHXKHFs9eJ" },
  { id: "m4", src: px(8106652), title: "Akhirnya Wisuda!", date: "2024-08-20", category: "Perayaan", note: "Bertahun-tahun perjuangan terbayar hari ini.", location: "Kampus", featured: true, spotifyUrl: "https://open.spotify.com/track/7qiZfU4dY1lWllzX7mPBI3" },
  { id: "m5", src: px(7148441), title: "Pantai & Cerita", date: "2022-09-10", category: "Sahabat", note: "Duduk di menara penjaga pantai, bercerita sampai gelap.", location: "Pantai Kuta" },
  { id: "m6", src: px(13776908), title: "Ayah & Si Kecil", date: "2022-05-18", category: "Keluarga", note: "Ciuman kecil yang berarti segalanya.", location: "Taman Kota", spotifyUrl: "https://open.spotify.com/track/3U4isOIWM3VvDubwSI3y7a" },
  { id: "m7", src: px(16913353), title: "Jalan Sendiri", date: "2023-04-08", category: "Liburan", note: "Menyusuri pantai berbingkai pegunungan.", location: "Lombok" },
  { id: "m8", src: px(7944234), title: "Hujan Konfeti", date: "2024-08-21", category: "Perayaan", note: "Konfeti di mana-mana, senyum di semua wajah.", location: "Aula" },
  { id: "m9", src: px(24513636), title: "Padang Rumput", date: "2024-06-01", category: "Sahabat", note: "Sore yang tenang bersama orang-orang tersayang.", location: "Lembang" },
  { id: "m10", src: px(7642040), title: "Di Dekat Jendela", date: "2021-11-03", category: "Keluarga", note: "Bersama, itulah rumah sebenarnya.", location: "Rumah Nenek" },
  { id: "m11", src: px(5769636), title: "Siluet Senja", date: "2023-10-12", category: "Liburan", note: "Berjalan pelan di tepi pantai dengan gunung di kejauhan.", location: "Bali" },
  { id: "m12", src: px(7723815), title: "Mari Merayakan", date: "2025-01-01", category: "Perayaan", note: "Tahun baru, harapan baru.", location: "Jakarta" },
  { id: "m13", src: px(7148409), title: "Tawa Lepas", date: "2022-09-11", category: "Sahabat", note: "Lelucon yang hanya kami yang paham.", location: "Pantai Kuta" },
  { id: "m14", src: px(16098554), title: "Keluarga Kecil", date: "2021-02-14", category: "Keluarga", note: "Hari pertama menjadi bertiga.", location: "Bandung" },
  { id: "m15", src: px(4573065), title: "Van Kuning", date: "2024-11-22", category: "Liburan", note: "Road trip impian akhirnya terwujud.", location: "Pegunungan" },
  { id: "m16", src: px(7723811), title: "Pesta Kecil", date: "2024-08-22", category: "Perayaan", note: "Kartu ucapan dan dekorasi penuh cinta.", location: "Rumah" },
];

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
