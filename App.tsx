import { useEffect, useMemo, useState } from "react";
import type { Category, Memory } from "./data";
import { CATEGORIES, CATEGORY_EMOJI, INITIAL_MEMORIES, formatDate } from "./data";
import PhotoCard from "./components/PhotoCard";
import Lightbox from "./components/Lightbox";
import MemoryFormModal from "./components/MemoryFormModal";
import AdminPanel from "./components/AdminPanel";
import SpotifyEmbed from "./components/SpotifyEmbed";
import { DEFAULT_THEME_SONG, isValidSpotify } from "./utils/spotify";

type Filter = "Semua" | Category;
type View = "grid" | "timeline";

const LS_MEMORIES = "kenangan.memories.v2";
const LS_FAV = "kenangan.fav";
const LS_SETTINGS = "kenangan.settings";
const LS_CUSTOM_OLD = "kenangan.custom";

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function loadMemories(): Memory[] {
  const stored = load<Memory[] | null>(LS_MEMORIES, null);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  // Migrasi dari versi sebelumnya (foto unggahan lama + foto bawaan)
  const oldCustom = load<Memory[]>(LS_CUSTOM_OLD, []);
  return [...oldCustom, ...INITIAL_MEMORIES];
}

interface Settings {
  themeSong: string;
}

export default function App() {
  const [memories, setMemories] = useState<Memory[]>(loadMemories);
  const [favs, setFavs] = useState<Set<string>>(() => new Set(load<string[]>(LS_FAV, [])));
  const [settings, setSettings] = useState<Settings>(() =>
    load<Settings>(LS_SETTINGS, { themeSong: DEFAULT_THEME_SONG })
  );
  const [filter, setFilter] = useState<Filter>("Semua");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"new" | "old">("new");
  const [view, setView] = useState<View>("grid");
  const [onlyFav, setOnlyFav] = useState(false);
  const [onlyMusic, setOnlyMusic] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playerMounted, setPlayerMounted] = useState(false);

  const notify = (msg: string) => setToast(msg);

  useEffect(() => {
    try {
      localStorage.setItem(LS_MEMORIES, JSON.stringify(memories));
    } catch {
      setToast("Penyimpanan penuh — perubahan mungkin tidak tersimpan permanen. Export backup di Admin Panel.");
    }
  }, [memories]);

  useEffect(() => {
    localStorage.setItem(LS_FAV, JSON.stringify([...favs]));
  }, [favs]);

  useEffect(() => {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const publicMemories = useMemo(() => memories.filter((m) => !m.hidden), [memories]);

  const visible = useMemo(() => {
    const q = query.toLowerCase().trim();
    return publicMemories
      .filter((m) => filter === "Semua" || m.category === filter)
      .filter((m) => !onlyFav || favs.has(m.id))
      .filter((m) => !onlyMusic || m.spotifyUrl)
      .filter(
        (m) =>
          !q ||
          m.title.toLowerCase().includes(q) ||
          m.note.toLowerCase().includes(q) ||
          (m.location ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => (sort === "new" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  }, [publicMemories, filter, onlyFav, onlyMusic, favs, query, sort]);

  const toggleFav = (id: string) =>
    setFavs((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const counts = useMemo(() => {
    const c: Record<string, number> = { Semua: publicMemories.length };
    CATEGORIES.forEach((cat) => (c[cat] = publicMemories.filter((m) => m.category === cat).length));
    return c;
  }, [publicMemories]);

  const years = useMemo(() => {
    const groups = new Map<string, Memory[]>();
    visible.forEach((m) => {
      const y = m.date.slice(0, 4);
      if (!groups.has(y)) groups.set(y, []);
      groups.get(y)!.push(m);
    });
    return [...groups.entries()];
  }, [visible]);

  const openById = (id: string) => setLightbox(visible.findIndex((m) => m.id === id));

  const heroPics = useMemo(() => {
    const featured = publicMemories.filter((m) => m.featured);
    const base = featured.length >= 2 ? featured : publicMemories;
    return base.slice(0, 4);
  }, [publicMemories]);

  const musicCount = publicMemories.filter((m) => m.spotifyUrl).length;

  /* ---------- Operasi data (dipakai publik & admin) ---------- */
  const saveMemory = (m: Memory) =>
    setMemories((prev) => (prev.some((x) => x.id === m.id) ? prev.map((x) => (x.id === m.id ? m : x)) : [m, ...prev]));

  const patchMemory = (id: string, patch: Partial<Memory>) =>
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const deleteMemory = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
    setFavs((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
  };

  const importData = (data: unknown): boolean => {
    const raw: any = Array.isArray(data) ? { memories: data } : data;
    if (!raw || !Array.isArray(raw.memories)) return false;
    const cleaned: Memory[] = raw.memories
      .filter((m: any) => m && m.id && m.src && m.title)
      .map((m: any) => ({
        id: String(m.id),
        src: String(m.src),
        title: String(m.title),
        date: typeof m.date === "string" ? m.date : new Date().toISOString().slice(0, 10),
        category: CATEGORIES.includes(m.category) ? m.category : "Sahabat",
        note: typeof m.note === "string" ? m.note : "",
        location: m.location ? String(m.location) : undefined,
        spotifyUrl: m.spotifyUrl ? String(m.spotifyUrl) : undefined,
        hidden: Boolean(m.hidden),
        featured: Boolean(m.featured),
        custom: Boolean(m.custom),
      }));
    if (cleaned.length === 0) return false;
    setMemories(cleaned);
    if (Array.isArray(raw.favorites)) setFavs(new Set(raw.favorites.map(String)));
    if (typeof raw.themeSong === "string") setSettings({ themeSong: raw.themeSong });
    notify("Data berhasil diimpor 📥");
    return true;
  };

  const resetData = () => {
    setMemories(INITIAL_MEMORIES.map((m) => ({ ...m })));
    setFavs(new Set());
    setSettings({ themeSong: DEFAULT_THEME_SONG });
    notify("Galeri dikembalikan ke data awal ♻️");
  };

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-cream/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <a href="#" className="flex items-center gap-2">
            <span className="text-2xl">📸</span>
            <span className="font-serif text-xl font-extrabold tracking-tight">Album Kenangan</span>
          </a>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAdminOpen(true)}
              className="rounded-full bg-white px-3.5 py-2 text-sm font-semibold ring-1 ring-stone-300 transition hover:ring-stone-500 sm:px-4"
            >
              ⚙️ <span className="hidden sm:inline">Admin</span>
            </button>
            <button
              onClick={() => setAdding(true)}
              className="rounded-full bg-ink px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-rose sm:px-5"
            >
              + Tambah Foto
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-2 lg:pt-20">
        <div className="fade-up">
          <p className="font-hand text-3xl text-rose">setiap foto punya cerita… dan lagunya 🎵</p>
          <h1 className="mt-2 font-serif text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Kumpulan <span className="italic text-rose">Kenangan</span> yang Tak Terlupakan
          </h1>
          <p className="mt-6 max-w-lg text-lg text-stone-600">
            Tempat menyimpan momen berharga bersama sahabat, keluarga, perjalanan, dan perayaan — lengkap dengan lagu
            Spotify yang menemani tiap fotonya. Buka kembali, kenang lagi, dengarkan lagi.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#galeri" className="rounded-full bg-rose px-6 py-3 font-semibold text-white shadow-lg shadow-rose/30 transition hover:brightness-110">
              Lihat Galeri ↓
            </a>
            <button onClick={() => setAdding(true)} className="rounded-full border-2 border-ink px-6 py-3 font-semibold transition hover:bg-ink hover:text-white">
              Unggah Kenangan
            </button>
            {isValidSpotify(settings.themeSong) && (
              <button
                onClick={() => {
                  setPlayerMounted(true);
                  setPlayerOpen(true);
                }}
                className="rounded-full bg-[#191414] px-6 py-3 font-semibold text-white transition hover:brightness-125"
              >
                <span className="mr-1 text-[#1DB954]">♪</span> Putar Lagu Tema
              </button>
            )}
          </div>
          <div className="mt-10 flex flex-wrap gap-8">
            {[
              [publicMemories.length, "Foto"],
              [favs.size, "Favorit"],
              [musicCount, "Berlagu ♪"],
              [new Set(publicMemories.map((m) => m.date.slice(0, 4))).size, "Tahun"],
            ].map(([n, l]) => (
              <div key={l as string}>
                <p className="font-serif text-3xl font-extrabold">{n}</p>
                <p className="text-sm uppercase tracking-widest text-stone-500">{l}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mx-auto h-[420px] w-full max-w-md sm:h-[480px]">
          {heroPics.map((m, i) => {
            const pos = [
              "left-0 top-6 w-52 sm:w-60",
              "right-0 top-0 w-48 sm:w-56",
              "left-8 bottom-0 w-48 sm:w-56",
              "right-4 bottom-8 w-52 sm:w-60",
            ][i];
            const r = ["-8deg", "6deg", "4deg", "-5deg"][i];
            return (
              <button
                key={m.id}
                onClick={() => openById(m.id)}
                className={`floaty absolute bg-paper p-2.5 pb-8 text-left shadow-[0_10px_30px_rgba(59,47,42,0.2)] ${pos}`}
                style={{ ["--r" as string]: r, animationDelay: `${i * 0.8}s` }}
              >
                <span className="tape" />
                <img src={m.src} alt={m.title} className="aspect-square w-full object-cover" />
                <p className="absolute inset-x-0 bottom-1.5 truncate px-2 text-center font-hand text-xl">
                  {m.spotifyUrl ? "♪ " : ""}
                  {m.title}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Toolbar */}
      <section id="galeri" className="scroll-mt-20 border-y border-stone-200/70 bg-paper/70">
        <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative md:w-80">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">🔍</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul, lokasi, catatan..."
                className="w-full rounded-full border border-stone-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-rose focus:ring-2 focus:ring-rose/20"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setOnlyMusic((v) => !v)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${onlyMusic ? "bg-[#191414] text-white" : "bg-white ring-1 ring-stone-300 hover:ring-stone-400"}`}
              >
                <span className="text-[#1DB954]">♪</span> Ada Lagu
              </button>
              <button
                onClick={() => setOnlyFav((v) => !v)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${onlyFav ? "bg-rose text-white" : "bg-white ring-1 ring-stone-300 hover:ring-stone-400"}`}
              >
                ♥ Favorit
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as "new" | "old")}
                className="rounded-full bg-white px-4 py-2 text-sm ring-1 ring-stone-300 outline-none"
              >
                <option value="new">Terbaru</option>
                <option value="old">Terlama</option>
              </select>
              <div className="flex rounded-full bg-white p-1 ring-1 ring-stone-300">
                {(["grid", "timeline"] as View[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${view === v ? "bg-ink text-white" : "text-stone-600 hover:text-ink"}`}
                  >
                    {v === "grid" ? "▦ Album" : "☰ Linimasa"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(["Semua", ...CATEGORIES] as Filter[]).map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                  filter === c ? "bg-ink text-white shadow" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                {c === "Semua" ? "✨" : CATEGORY_EMOJI[c]} {c}
                <span className={`ml-1.5 text-xs ${filter === c ? "text-white/70" : "text-stone-400"}`}>{counts[c]}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery */}
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {visible.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-6xl">🗂️</p>
            <p className="mt-4 font-hand text-3xl">Belum ada kenangan di sini…</p>
            <p className="mt-1 text-stone-500">Coba ubah filter atau tambahkan foto baru.</p>
            <button onClick={() => setAdding(true)} className="mt-6 rounded-full bg-rose px-6 py-3 font-semibold text-white">
              + Tambah Kenangan
            </button>
          </div>
        ) : view === "grid" ? (
          <div className="columns-1 gap-8 sm:columns-2 lg:columns-3 xl:columns-4">
            {visible.map((m, i) => (
              <PhotoCard
                key={m.id}
                memory={m}
                index={i}
                favorite={favs.has(m.id)}
                onOpen={() => setLightbox(i)}
                onToggleFav={() => toggleFav(m.id)}
                onDelete={
                  m.custom
                    ? () => {
                        deleteMemory(m.id);
                        notify("Kenangan dihapus 🗑️");
                      }
                    : undefined
                }
              />
            ))}
          </div>
        ) : (
          <div className="relative mx-auto max-w-4xl">
            <div className="absolute bottom-0 left-4 top-0 w-0.5 bg-stone-300 sm:left-1/2" />
            {years.map(([year, items]) => (
              <div key={year} className="mb-12">
                <div className="relative mb-8 flex sm:justify-center">
                  <span className="relative z-10 rounded-full bg-ink px-5 py-1.5 font-serif text-xl font-bold text-white">{year}</span>
                </div>
                {items.map((m, i) => (
                  <div
                    key={m.id}
                    className={`fade-up relative mb-10 flex pl-12 sm:pl-0 ${i % 2 === 0 ? "sm:justify-start" : "sm:justify-end"}`}
                  >
                    <span className="absolute left-[11px] top-8 z-10 h-3.5 w-3.5 rounded-full border-2 border-cream bg-rose sm:left-1/2 sm:-translate-x-1/2" />
                    <button
                      onClick={() => openById(m.id)}
                      className={`group flex w-full gap-4 rounded-xl bg-paper p-3 text-left shadow-[0_6px_20px_rgba(59,47,42,0.1)] transition hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(59,47,42,0.18)] sm:w-[calc(50%-2rem)] ${
                        i % 2 === 0 ? "" : "sm:flex-row-reverse sm:text-right"
                      }`}
                    >
                      <img src={m.src} alt={m.title} className="h-28 w-28 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0 py-1">
                        <p className="text-xs uppercase tracking-widest text-rose">{formatDate(m.date)}</p>
                        <p className="font-hand text-2xl leading-tight">{m.title}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-stone-600">{m.note}</p>
                        <p className="mt-1 text-xs text-stone-400">
                          {CATEGORY_EMOJI[m.category]} {m.category}
                          {m.spotifyUrl ? " · ♪ Spotify" : ""}
                          {favs.has(m.id) ? " · ♥" : ""}
                        </p>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Quote */}
      <section className="mx-auto max-w-3xl px-4 pb-20 text-center">
        <p className="font-serif text-2xl italic leading-relaxed text-stone-700 sm:text-3xl">
          “Kita tidak mengingat hari-hari, kita mengingat momen-momen.”
        </p>
        <p className="mt-3 font-hand text-2xl text-rose">— Cesare Pavese</p>
      </section>

      <footer className="border-t border-stone-200 py-8 text-center text-sm text-stone-500">
        Dibuat dengan ♥ untuk menyimpan kenangan · Foto contoh dari Pexels · Musik oleh Spotify
        <button onClick={() => setAdminOpen(true)} className="ml-2 font-medium text-stone-600 underline hover:text-rose">
          Masuk Admin
        </button>
      </footer>

      {/* Pemutar lagu tema melayang */}
      {isValidSpotify(settings.themeSong) && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
          {playerMounted && (
            <div className={`w-[320px] max-w-[calc(100vw-2.5rem)] ${playerOpen ? "fade-up block" : "hidden"}`}>
              <SpotifyEmbed url={settings.themeSong} compact showOpenLink={false} />
            </div>
          )}
          <button
            onClick={() => {
              setPlayerMounted(true);
              setPlayerOpen((o) => !o);
            }}
            className="flex items-center gap-2 rounded-full bg-[#191414] py-2.5 pl-3 pr-5 text-sm font-semibold text-white shadow-2xl transition hover:scale-[1.03]"
          >
            <span className={`grid h-8 w-8 place-items-center rounded-full bg-[#1DB954] text-black ${playerOpen ? "animate-pulse" : ""}`}>♪</span>
            {playerOpen ? "Tutup Lagu Tema" : "Lagu Tema Album"}
          </button>
        </div>
      )}

      {lightbox !== null && visible[lightbox] && (
        <Lightbox
          items={visible}
          index={lightbox}
          favorites={favs}
          onClose={() => setLightbox(null)}
          onChange={setLightbox}
          onToggleFav={toggleFav}
        />
      )}

      {adding && (
        <MemoryFormModal
          onClose={() => setAdding(false)}
          onSave={(m) => {
            saveMemory(m);
            setAdding(false);
            setFilter("Semua");
            notify("Kenangan baru berhasil disimpan! 🎉");
          }}
        />
      )}

      {adminOpen && (
        <AdminPanel
          memories={memories}
          favorites={favs}
          themeSong={settings.themeSong}
          onClose={() => setAdminOpen(false)}
          onSaveMemory={saveMemory}
          onDelete={(id) => {
            deleteMemory(id);
            notify("Foto dihapus 🗑️");
          }}
          onPatch={patchMemory}
          onBulkPatch={(ids, patch) => {
            setMemories((prev) => prev.map((m) => (ids.includes(m.id) ? { ...m, ...patch } : m)));
            notify(`${ids.length} foto diperbarui ✅`);
          }}
          onBulkDelete={(ids) => {
            setMemories((prev) => prev.filter((m) => !ids.includes(m.id)));
            notify(`${ids.length} foto dihapus 🗑️`);
          }}
          onThemeSongChange={(url) => setSettings({ themeSong: url })}
          onReset={resetData}
          onImport={importData}
          notify={notify}
        />
      )}

      {toast && (
        <div className="fade-up fixed bottom-6 left-1/2 z-[80] w-max max-w-[92vw] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-center text-sm text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
