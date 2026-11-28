import { useEffect, useMemo, useRef, useState } from "react";
import type { AlbumSettings, Memory } from "./data";
import { BASE_CATEGORIES, DEFAULT_SETTINGS, INITIAL_MEMORIES, THEME_LABELS, categoryEmoji, daysTogether, formatDate, migrateCategory } from "./data";
import type { ThemeMode } from "./data";
import PhotoCard from "./components/PhotoCard";
import Lightbox from "./components/Lightbox";
import MemoryFormModal from "./components/MemoryFormModal";
import AdminPanel from "./components/AdminPanel";
import SpotifyEmbed from "./components/SpotifyEmbed";
import Cinema from "./components/Cinema";
import Soundtrack from "./components/Soundtrack";
import OnThisDay from "./components/OnThisDay";
import { isValidSpotify } from "./utils/spotify";
import { useIsAdmin } from "./hooks/useIsAdmin";
import { loadJSON, saveJSON } from "./utils/safeStorage";

type Filter = "Semua" | string;
type View = "grid" | "timeline";

const LS_MEMORIES = "marmir.memories.v3";
const LS_FAV = "marmir.fav";
const LS_SETTINGS = "marmir.settings";
const LS_CUSTOM_OLD = "kenangan.custom";
const LS_MEMORIES_OLD = "kenangan.memories.v2";

function loadMemories(): Memory[] {
  const stored = loadJSON<Memory[] | null>(LS_MEMORIES, null) ?? loadJSON<Memory[] | null>(LS_MEMORIES_OLD, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored.map((m) => ({ ...m, category: migrateCategory(m.category) }));
  }
  const oldCustom = loadJSON<Memory[]>(LS_CUSTOM_OLD, []);
  return [...oldCustom, ...INITIAL_MEMORIES].map((m) => ({ ...m, category: migrateCategory(m.category) }));
}

function loadSettings(): AlbumSettings {
  const stored = loadJSON<Partial<AlbumSettings>>(LS_SETTINGS, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

interface Toast {
  msg: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function App() {
  const isAdmin = useIsAdmin();
  const [memories, setMemories] = useState<Memory[]>(loadMemories);
  const [favs, setFavs] = useState<Set<string>>(() => new Set(loadJSON<string[]>(LS_FAV, [])));
  const [settings, setSettings] = useState<AlbumSettings>(loadSettings);
  const [filter, setFilter] = useState<Filter>("Semua");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"new" | "old">("new");
  const [view, setView] = useState<View>("grid");
  const [onlyFav, setOnlyFav] = useState(false);
  const [onlyMusic, setOnlyMusic] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [cinemaOpen, setCinemaOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playerMounted, setPlayerMounted] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const lastDeleted = useRef<{ memory: Memory; index: number } | null>(null);

  const notify = (msg: string) => setToast({ msg });

  /* ---------- persistensi ---------- */
  useEffect(() => {
    if (!saveJSON(LS_MEMORIES, memories)) {
      setToast({ msg: "Penyimpanan penuh — perubahan mungkin tidak tersimpan permanen. Export backup di Admin Panel." });
    }
  }, [memories]);

  useEffect(() => {
    saveJSON(LS_FAV, [...favs]);
  }, [favs]);

  useEffect(() => {
    saveJSON(LS_SETTINGS, settings);
  }, [settings]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  /* ---------- tema & aksen ---------- */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = settings.theme === "dark" || (settings.theme === "auto" && mq.matches);
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.style.setProperty("--color-rose", settings.accent);
    document.title = `${settings.albumTitle} — Kisah Cinta ${settings.owner}`;
  }, [settings.accent, settings.albumTitle, settings.owner]);

  /* ---------- bilah progres gulir ---------- */
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      setScrollPct(h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const categories = useMemo(() => {
    const all = [...BASE_CATEGORIES, ...(settings.customCategories ?? [])];
    return [...new Set(all)];
  }, [settings.customCategories]);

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

  const toggleFav = (id: string) => {
    if (!isAdmin) return locked("Favorit hanya bisa diubah oleh admin 🔒");
    setFavs((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { Semua: publicMemories.length };
    categories.forEach((cat) => (c[cat] = publicMemories.filter((m) => m.category === cat).length));
    return c;
  }, [publicMemories, categories]);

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
  const days = daysTogether(settings.anniversary);

  /* ---------- kunci admin: hanya admin boleh mengubah ---------- */
  const locked = (msg?: string) => {
    setToast({ msg: msg ?? "Masuk sebagai admin dulu untuk mengubah album 🔒" });
    setAdminOpen(true);
  };

  const requireAdmin = (): boolean => {
    if (isAdmin) return true;
    locked();
    return false;
  };

  /* ---------- operasi data (semua dijaga kunci admin) ---------- */
  const saveMemory = (m: Memory) => {
    if (!requireAdmin()) return;
    setMemories((prev) => (prev.some((x) => x.id === m.id) ? prev.map((x) => (x.id === m.id ? m : x)) : [m, ...prev]));
  };

  const saveMany = (ms: Memory[]) => {
    if (!requireAdmin()) return;
    setMemories((prev) => [...ms, ...prev]);
  };

  const patchMemory = (id: string, patch: Partial<Memory>) => {
    if (!requireAdmin()) return;
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const deleteMemory = (id: string) => {
    if (!requireAdmin()) return;
    setMemories((prev) => {
      const idx = prev.findIndex((m) => m.id === id);
      if (idx >= 0) lastDeleted.current = { memory: prev[idx], index: idx };
      return prev.filter((m) => m.id !== id);
    });
    setFavs((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
    setToast({
      msg: "Kenangan dihapus — bisa dibatalkan",
      actionLabel: "↩ Urungkan",
      onAction: () => {
        const d = lastDeleted.current;
        if (!d) return;
        setMemories((prev) => {
          const next = [...prev];
          next.splice(Math.min(d.index, next.length), 0, d.memory);
          return next;
        });
        lastDeleted.current = null;
        notify("Penghapusan dibatalkan ↩️");
      },
    });
  };

  const importData = (data: unknown): boolean => {
    if (!requireAdmin()) return false;
    const raw: any = Array.isArray(data) ? { memories: data } : data;
    if (!raw || !Array.isArray(raw.memories)) return false;
    const cleaned: Memory[] = raw.memories
      .filter((m: any) => m && m.id && m.src && m.title)
      .map((m: any) => ({
        id: String(m.id),
        src: String(m.src),
        title: String(m.title),
        date: typeof m.date === "string" ? m.date : new Date().toISOString().slice(0, 10),
        category: migrateCategory(String(m.category ?? "Kencan")),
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
    if (raw.settings && typeof raw.settings === "object") {
      setSettings((s) => ({ ...s, ...raw.settings }));
    } else if (typeof raw.themeSong === "string") {
      setSettings((s) => ({ ...s, themeSong: raw.themeSong }));
    }
    notify("Data berhasil diimpor 📥");
    return true;
  };

  const resetData = () => {
    if (!requireAdmin()) return;
    setMemories(INITIAL_MEMORIES.map((m) => ({ ...m })));
    setFavs(new Set());
    setSettings({ ...DEFAULT_SETTINGS });
    notify("Galeri dikembalikan ke data awal ♻️");
  };

  const cycleTheme = () => {
    const order: ThemeMode[] = ["light", "dark", "auto"];
    const next = order[(order.indexOf(settings.theme) + 1) % order.length];
    setSettings((s) => ({ ...s, theme: next }));
    notify(`Tema: ${THEME_LABELS[next]}`);
  };

  /* ---------- pintasan keyboard ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable) return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key.toLowerCase() === "c") {
        if (publicMemories.length) setCinemaOpen(true);
      } else if (e.key.toLowerCase() === "s") {
        if (publicMemories.length) {
          const pick = publicMemories[Math.floor(Math.random() * publicMemories.length)];
          openById(pick.id);
        }
      } else if (e.key.toLowerCase() === "t") {
        cycleTheme();
      } else if (e.key.toLowerCase() === "n") {
        if (requireAdmin()) setAdding(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicMemories, settings.theme, isAdmin]);

  const addButton = (className: string) => (
    <button
      onClick={() => (isAdmin ? setAdding(true) : locked("Hanya admin yang bisa menambah foto 🔒"))}
      className={className}
      title={isAdmin ? "Tambah foto" : "Hanya admin yang bisa menambah foto 🔒"}
    >
      {isAdmin ? "+ Tambah Foto" : "🔒 Tambah (admin)"}
    </button>
  );

  return (
    <div className="min-h-screen">
      {/* Bilah progres gulir */}
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent">
        <div className="h-full bg-rose transition-[width] duration-150" style={{ width: `${scrollPct * 100}%` }} />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-line bg-cream/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <a href="#" className="flex items-center gap-2">
            <span className="text-2xl">💌</span>
            <span className="font-serif text-xl font-extrabold tracking-tight">{settings.albumTitle}</span>
            <span className="hidden text-xs text-stone-500 sm:inline">· {settings.owner}</span>
          </a>
          <nav className="hidden items-center gap-1 text-sm font-medium md:flex">
            <a href="#galeri" className="rounded-full px-3 py-2 hover:bg-surface-2">🖼️ Galeri</a>
            {settings.showSoundtrack && <a href="#soundtrack" className="rounded-full px-3 py-2 hover:bg-surface-2">🎧 Soundtrack</a>}
            {settings.showAbout && <a href="#tentang" className="rounded-full px-3 py-2 hover:bg-surface-2">🌿 Tentang</a>}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={cycleTheme} title={`Tema: ${THEME_LABELS[settings.theme]} (T)`} className="grid h-9 w-9 place-items-center rounded-full bg-surface-2 text-sm ring-1 ring-line transition hover:ring-softer sm:h-10 sm:w-10">
              {settings.theme === "dark" ? "🌙" : settings.theme === "light" ? "☀️" : "🌓"}
            </button>
            {publicMemories.length > 0 && (
              <button onClick={() => setCinemaOpen(true)} title="Mode Bioskop (C)" className="hidden h-9 w-9 place-items-center rounded-full bg-surface-2 text-sm ring-1 ring-line transition hover:ring-softer sm:grid sm:h-10 sm:w-10">
                🎬
              </button>
            )}
            <button
              onClick={() => setAdminOpen(true)}
              className="rounded-full bg-paper px-3.5 py-2 text-sm font-semibold ring-1 ring-line transition hover:ring-softer sm:px-4"
              title={isAdmin ? "Buka Admin Panel" : "Masuk sebagai admin untuk mengubah album"}
            >
              {isAdmin ? "⚙️ Admin" : "🔒 Admin"}
            </button>
            {addButton("rounded-full bg-ink px-3.5 py-2 text-sm font-semibold text-paper transition hover:bg-rose sm:px-5")}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-2 lg:pt-20">
        <div className="fade-up">
          <p className="font-hand text-3xl text-rose">{settings.heroKicker}</p>
          <h1 className="mt-2 font-serif text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">{settings.heroTitle}</h1>
          <p className="mt-6 max-w-lg text-lg text-stone-600">{settings.heroSubtitle}</p>
          {days !== null && (
            <div className="mt-6 inline-flex items-center gap-3 rounded-2xl bg-paper px-5 py-3 shadow-sm ring-1 ring-line/70">
              <span className="text-3xl">💞</span>
              <span>
                <b className="font-serif text-2xl">{days.toLocaleString("id-ID")} hari</b>{" "}
                <span className="text-sm text-stone-500">bersama sejak {formatDate(settings.anniversary)}</span>
              </span>
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#galeri" className="rounded-full bg-rose px-6 py-3 font-semibold text-white shadow-lg shadow-rose/30 transition hover:brightness-110">
              Lihat Galeri ↓
            </a>
            {addButton("rounded-full border-2 border-ink px-6 py-3 font-semibold transition hover:bg-ink hover:text-paper")}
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
          {settings.showStats && (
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
          )}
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

      <OnThisDay memories={publicMemories} onOpen={openById} />

      {/* Toolbar */}
      <section id="galeri" className="mt-12 scroll-mt-20 border-y border-line bg-surface-2/60">
        <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative md:w-80">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">🔍</span>
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul, lokasi, catatan...  ( / )"
                className="w-full rounded-full border border-stone-300 bg-paper py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-rose focus:ring-2 focus:ring-rose/20"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setOnlyMusic((v) => !v)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${onlyMusic ? "bg-[#191414] text-white" : "bg-paper ring-1 ring-line hover:ring-softer"}`}
              >
                <span className="text-[#1DB954]">♪</span> Ada Lagu
              </button>
              <button
                onClick={() => (isAdmin ? setOnlyFav((v) => !v) : locked("Favorit — khusus admin (klik untuk masuk)"))}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${onlyFav ? "bg-rose text-white" : "bg-paper ring-1 ring-line hover:ring-softer"}`}
                title={isAdmin ? "Favorit" : "Favorit — khusus admin 🔒"}
              >
                {isAdmin ? "♥ Favorit" : "🔒 Favorit"}
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as "new" | "old")}
                className="rounded-full bg-paper px-4 py-2 text-sm ring-1 ring-line outline-none"
              >
                <option value="new">Terbaru</option>
                <option value="old">Terlama</option>
              </select>
              <div className="flex rounded-full bg-paper p-1 ring-1 ring-line">
                {(["grid", "timeline"] as View[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${view === v ? "bg-ink text-paper" : "text-soft hover:text-ink"}`}
                  >
                    {v === "grid" ? "▦ Album" : "☰ Linimasa"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {(["Semua", ...categories] as Filter[]).map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                  filter === c ? "bg-ink text-paper shadow" : "bg-surface-2 text-soft hover:bg-line hover:text-ink"
                }`}
              >
                {c === "Semua" ? "✨" : categoryEmoji(c)} {c}
                <span className={`ml-1.5 text-xs ${filter === c ? "text-paper/50" : "text-stone-400"}`}>{counts[c] ?? 0}</span>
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
            <p className="mt-1 text-stone-500">Coba ubah filter{isAdmin ? " atau tambahkan foto baru." : "."}</p>
            {isAdmin ? (
              <button onClick={() => setAdding(true)} className="mt-6 rounded-full bg-rose px-6 py-3 font-semibold text-white">
                + Tambah Kenangan
              </button>
            ) : (
              <button onClick={() => locked("Hanya admin yang bisa menambah foto 🔒")} className="mt-6 rounded-full bg-rose px-6 py-3 font-semibold text-white">
                🔒 Tambah Kenangan
              </button>
            )}
          </div>
        ) : view === "grid" ? (
          <div className="columns-1 gap-8 sm:columns-2 lg:columns-3 xl:columns-4">
            {visible.map((m, i) => (
              <PhotoCard
                key={m.id}
                memory={m}
                index={i}
                favorite={favs.has(m.id)}
                isAdmin={isAdmin}
                onOpen={() => setLightbox(i)}
                onToggleFav={() => toggleFav(m.id)}
                onLocked={() => locked("Favorit hanya bisa diubah oleh admin 🔒")}
                onDelete={isAdmin ? () => deleteMemory(m.id) : undefined}
              />
            ))}
          </div>
        ) : (
          <div className="relative mx-auto max-w-4xl">
            <div className="absolute bottom-0 left-4 top-0 w-0.5 bg-line sm:left-1/2" />
            {years.map(([year, items]) => (
              <div key={year} className="mb-12">
                <div className="relative mb-8 flex sm:justify-center">
                  <span className="relative z-10 rounded-full bg-ink px-5 py-1.5 font-serif text-xl font-bold text-paper">
                    {year}
                    <span className="ml-2 text-xs font-sans font-normal text-paper/50">{items.length} momen</span>
                  </span>
                </div>
                {items.map((m, i) => (
                  <div
                    key={m.id}
                    className={`fade-up relative mb-10 flex pl-12 sm:pl-0 ${i % 2 === 0 ? "sm:justify-start" : "sm:justify-end"}`}
                  >
                    <span className="absolute left-[11px] top-8 z-10 h-3.5 w-3.5 rounded-full border-2 border-cream bg-rose sm:left-1/2 sm:-translate-x-1/2" />
                    <button
                      onClick={() => openById(m.id)}
                      className={`group flex w-full gap-4 rounded-xl bg-paper p-3 text-left shadow-sm ring-1 ring-line/60 transition hover:-translate-y-1 hover:shadow-lg sm:w-[calc(50%-2rem)] ${
                        i % 2 === 0 ? "" : "sm:flex-row-reverse sm:text-right"
                      }`}
                    >
                      <img src={m.src} alt={m.title} className="h-28 w-28 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0 py-1">
                        <p className="text-xs uppercase tracking-widest text-rose">{formatDate(m.date)}</p>
                        <p className="font-hand text-2xl leading-tight">{m.title}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-stone-600">{m.note}</p>
                        <p className="mt-1 text-xs text-stone-400">
                          {categoryEmoji(m.category)} {m.category}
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

      {settings.showSoundtrack && <Soundtrack memories={publicMemories} onOpen={openById} />}

      {/* Tentang — HTML dari admin */}
      {settings.showAbout && (
        <section id="tentang" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-16 text-center">
          <h2 className="font-serif text-4xl font-extrabold">{settings.aboutTitle}</h2>
          <div className="html-content mt-4 text-left text-stone-600 sm:text-center" dangerouslySetInnerHTML={{ __html: settings.aboutHtml }} />
        </section>
      )}

      {/* Kutipan */}
      {settings.showQuote && (
        <section className="mx-auto max-w-3xl px-4 pb-16 text-center">
          <p className="font-serif text-2xl italic leading-relaxed text-stone-700 sm:text-3xl">“{settings.quote}”</p>
          <p className="mt-3 font-hand text-2xl text-rose">— {settings.quoteAuthor}</p>
        </section>
      )}

      {/* Blok HTML bebas dari admin */}
      {settings.customHtml && (
        <section className="mx-auto max-w-4xl px-4 pb-16">
          <div className="html-content rounded-3xl bg-paper p-6 shadow-sm ring-1 ring-line/70 sm:p-8" dangerouslySetInnerHTML={{ __html: settings.customHtml }} />
        </section>
      )}

      <footer className="border-t border-line py-10 text-center text-sm text-soft">
        <div className="html-content" dangerouslySetInnerHTML={{ __html: settings.footerHtml }} />
        {days !== null && <p className="mt-2 text-xs">{days.toLocaleString("id-ID")} hari bersama · {settings.albumTitle}</p>}
        <button onClick={() => setAdminOpen(true)} className="mt-3 font-medium text-soft underline hover:text-rose">
          {isAdmin ? "Buka Admin Panel" : "Masuk Admin"}
        </button>
      </footer>

      {/* Pemutar lagu tema melayang */}
      {isValidSpotify(settings.themeSong) && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
          {playerMounted && (
            <div className={`w-[320px] max-w-[calc(100vw-2.5rem)] ${playerOpen ? "fade-up block" : "hidden"}`}>
              <SpotifyEmbed url={settings.themeSong} compact showOpenLink={false} />
              <p className="mt-1 rounded-lg bg-black/70 px-3 py-1.5 text-center text-[11px] text-white/80">Klik ▶ untuk mendengar lagu tema (pratinjau 30 detik).</p>
            </div>
          )}
          <button
            onClick={() => {
              setPlayerMounted(true);
              setPlayerOpen((o) => !o);
            }}
            className="flex items-center gap-2 rounded-full bg-[#191414] py-2 pl-2 pr-4 text-sm font-semibold text-white shadow-2xl transition hover:scale-[1.03] sm:pl-3 sm:pr-5"
          >
            <span className={`grid h-8 w-8 place-items-center rounded-full bg-[#1DB954] text-black ${playerOpen ? "animate-pulse" : ""}`}>♪</span>
            <span className="hidden sm:inline">{playerOpen ? "Tutup Lagu Tema" : "Lagu Tema Album"}</span>
            <span className="sm:hidden">Lagu Tema</span>
          </button>
        </div>
      )}

      {lightbox !== null && visible[lightbox] && (
        <Lightbox
          items={visible}
          index={lightbox}
          favorites={favs}
          isAdmin={isAdmin}
          onClose={() => setLightbox(null)}
          onChange={setLightbox}
          onToggleFav={toggleFav}
          onLocked={() => locked("Favorit hanya bisa diubah oleh admin 🔒")}
          notify={notify}
        />
      )}

      {cinemaOpen && publicMemories.length > 0 && <Cinema items={publicMemories} onClose={() => setCinemaOpen(false)} />}

      {adding && isAdmin && (
        <MemoryFormModal
          categories={categories}
          onClose={() => setAdding(false)}
          onSave={(m) => {
            saveMemory(m);
            setAdding(false);
            setFilter("Semua");
            notify("Kenangan baru berhasil disimpan! 🎉");
          }}
          onSaveMany={(ms) => {
            saveMany(ms);
            setAdding(false);
            setFilter("Semua");
            notify(`${ms.length} kenangan baru berhasil disimpan! 🎉`);
          }}
        />
      )}

      {adminOpen && (
        <AdminPanel
          memories={memories}
          favorites={favs}
          settings={settings}
          categories={categories}
          onClose={() => setAdminOpen(false)}
          onSaveMemory={saveMemory}
          onSaveMany={saveMany}
          onDelete={deleteMemory}
          onPatch={patchMemory}
          onBulkPatch={(ids, patch) => {
            if (!requireAdmin()) return;
            setMemories((prev) => prev.map((m) => (ids.includes(m.id) ? { ...m, ...patch } : m)));
            notify(`${ids.length} foto diperbarui ✅`);
          }}
          onBulkDelete={(ids) => {
            if (!requireAdmin()) return;
            setMemories((prev) => prev.filter((m) => !ids.includes(m.id)));
            notify(`${ids.length} foto dihapus 🗑️`);
          }}
          onSettingsChange={(patch) => {
            if (!requireAdmin()) return;
            setSettings((s) => ({ ...s, ...patch }));
          }}
          onReset={resetData}
          onImport={importData}
          notify={notify}
        />
      )}

      {toast && (
        <div className="fade-up fixed bottom-6 left-1/2 z-[80] flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-full bg-ink px-5 py-3 text-center text-sm text-paper shadow-xl">
          <span>{toast.msg}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              onClick={() => {
                toast.onAction!();
                setToast(null);
              }}
              className="shrink-0 rounded-full bg-rose px-3 py-1 text-xs font-bold text-white hover:brightness-110"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
