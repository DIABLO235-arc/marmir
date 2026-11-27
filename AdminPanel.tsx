import { useMemo, useRef, useState } from "react";
import type { Memory } from "../data";
import { CATEGORIES, CATEGORY_EMOJI, formatDate } from "../data";
import MemoryFormModal from "./MemoryFormModal";
import SpotifyEmbed from "./SpotifyEmbed";
import { isValidSpotify } from "../utils/spotify";

export const ADMIN_PASSWORD = "admin123";
const SESSION_KEY = "kenangan.admin.session";

type Tab = "foto" | "musik" | "data";
type StatusFilter = "semua" | "tampil" | "sembunyi" | "unggulan" | "ada-lagu" | "tanpa-lagu";

export interface AdminPanelProps {
  memories: Memory[];
  favorites: Set<string>;
  themeSong: string;
  onClose: () => void;
  onSaveMemory: (m: Memory) => void;
  onDelete: (id: string) => void;
  onPatch: (id: string, patch: Partial<Memory>) => void;
  onBulkPatch: (ids: string[], patch: Partial<Memory>) => void;
  onBulkDelete: (ids: string[]) => void;
  onThemeSongChange: (url: string) => void;
  onReset: () => void;
  onImport: (data: unknown) => boolean;
  notify: (msg: string) => void;
}

export default function AdminPanel(props: AdminPanelProps) {
  const { memories, favorites, themeSong, onClose, notify } = props;
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION_KEY) === "1");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [tab, setTab] = useState<Tab>("foto");
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("Semua");
  const [status, setStatus] = useState<StatusFilter>("semua");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Memory | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [themeInput, setThemeInput] = useState(themeSong);
  const [importMsg, setImportMsg] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(
    () => ({
      total: memories.length,
      tampil: memories.filter((m) => !m.hidden).length,
      sembunyi: memories.filter((m) => m.hidden).length,
      lagu: memories.filter((m) => m.spotifyUrl).length,
      unggulan: memories.filter((m) => m.featured).length,
    }),
    [memories]
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return memories.filter((m) => {
      if (catFilter !== "Semua" && m.category !== catFilter) return false;
      if (status === "tampil" && m.hidden) return false;
      if (status === "sembunyi" && !m.hidden) return false;
      if (status === "unggulan" && !m.featured) return false;
      if (status === "ada-lagu" && !m.spotifyUrl) return false;
      if (status === "tanpa-lagu" && m.spotifyUrl) return false;
      if (q && !(m.title + " " + m.note + " " + (m.location ?? "")).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [memories, query, catFilter, status]);

  const toggleSelect = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const login = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, "1");
      setAuthed(true);
      setLoginError("");
      notify("Selamat datang, Admin 👋");
    } else {
      setLoginError("Kata sandi salah. Coba lagi.");
    }
  };

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setAuthed(false);
    onClose();
  };

  const exportData = () => {
    const payload = {
      app: "album-kenangan",
      version: 2,
      exportedAt: new Date().toISOString(),
      memories,
      favorites: [...favorites],
      themeSong,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "album-kenangan-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
    notify("Backup berhasil diunduh ⬇️");
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      setImportMsg(props.onImport(parsed) ? "✅ Impor berhasil. Data galeri sudah diperbarui." : "❌ Format file tidak dikenali.");
    } catch {
      setImportMsg("❌ File bukan JSON yang valid.");
    }
  };

  /* ---------- LOGIN ---------- */
  if (!authed) {
    return (
      <div className="fade-in fixed inset-0 z-50 grid place-items-center bg-[#1d1714]/70 p-4 backdrop-blur-sm" onClick={onClose}>
        <form onSubmit={login} onClick={(e) => e.stopPropagation()} className="fade-up w-full max-w-sm rounded-2xl bg-paper p-8 shadow-2xl">
          <div className="text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ink text-3xl text-white">🔐</div>
            <h2 className="mt-4 font-serif text-3xl font-extrabold">Admin Panel</h2>
            <p className="mt-1 text-sm text-stone-500">Masuk untuk mengatur foto, lagu, dan tampilan album.</p>
          </div>
          <label className="mt-6 block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">Kata sandi admin</span>
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-rose focus:ring-2 focus:ring-rose/20"
            />
          </label>
          {loginError && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{loginError}</p>}
          <button className="mt-5 w-full rounded-full bg-ink py-3 font-semibold text-white transition hover:bg-rose">Masuk ke Panel →</button>
          <button type="button" onClick={onClose} className="mt-2 w-full rounded-full py-2 text-sm text-stone-500 hover:bg-stone-100">
            Kembali ke galeri
          </button>
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-700">
            Demo: kata sandi <b>admin123</b>
            <br />
            Ganti di <code>src/components/AdminPanel.tsx</code>
          </p>
        </form>
      </div>
    );
  }

  /* ---------- PANEL ---------- */
  const tabBtn = (t: Tab, label: string) => (
    <button
      onClick={() => setTab(t)}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-300 hover:text-ink"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="fade-in fixed inset-0 z-50 overflow-y-auto bg-cream">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-xl text-white">⚙️</span>
            <div>
              <p className="font-serif text-xl font-extrabold leading-none">Admin Panel</p>
              <p className="text-xs text-stone-500">Album Kenangan · mode pengelola aktif</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-full bg-white px-4 py-2 text-sm font-medium ring-1 ring-stone-300 hover:ring-stone-400">
              👁 Lihat Galeri
            </button>
            <button onClick={logout} className="rounded-full bg-red-50 px-4 py-2 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-100">
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Statistik */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            ["🖼️", stats.total, "Total Foto"],
            ["👁️", stats.tampil, "Tampil"],
            ["🙈", stats.sembunyi, "Disembunyikan"],
            ["♪", stats.lagu, "Ada Lagu Spotify"],
            ["⭐", stats.unggulan, "Unggulan"],
          ].map(([icon, n, label]) => (
            <div key={label as string} className="rounded-2xl bg-paper p-4 shadow-sm ring-1 ring-stone-200/70">
              <p className="text-2xl">{icon}</p>
              <p className="mt-1 font-serif text-3xl font-extrabold">{n}</p>
              <p className="text-xs uppercase tracking-widest text-stone-500">{label}</p>
            </div>
          ))}
        </div>

        {/* Per kategori */}
        <div className="mt-4 rounded-2xl bg-paper p-4 shadow-sm ring-1 ring-stone-200/70">
          <div className="grid gap-3 sm:grid-cols-4">
            {CATEGORIES.map((c) => {
              const n = memories.filter((m) => m.category === c).length;
              const pct = stats.total ? Math.round((n / stats.total) * 100) : 0;
              return (
                <div key={c}>
                  <p className="flex justify-between text-sm">
                    <span>
                      {CATEGORY_EMOJI[c]} {c}
                    </span>
                    <b>{n}</b>
                  </p>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200">
                    <div className="h-full rounded-full bg-rose transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {tabBtn("foto", "🖼️ Kelola Foto")}
            {tabBtn("musik", "♪ Musik & Spotify")}
            {tabBtn("data", "💾 Data & Backup")}
          </div>
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="rounded-full bg-rose px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose/30 hover:brightness-110"
          >
            + Tambah Foto
          </button>
        </div>

        {/* ===== TAB FOTO ===== */}
        {tab === "foto" && (
          <div className="mt-4 rounded-2xl bg-paper shadow-sm ring-1 ring-stone-200/70">
            <div className="flex flex-col gap-3 border-b border-stone-200 p-4 lg:flex-row lg:items-center">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="🔍 Cari foto..."
                className="rounded-full border border-stone-300 px-4 py-2 text-sm outline-none focus:border-rose lg:w-64"
              />
              <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="rounded-full border border-stone-300 px-3 py-2 text-sm outline-none">
                <option>Semua</option>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="rounded-full border border-stone-300 px-3 py-2 text-sm outline-none">
                <option value="semua">Semua status</option>
                <option value="tampil">👁️ Tampil</option>
                <option value="sembunyi">🙈 Disembunyikan</option>
                <option value="unggulan">⭐ Unggulan</option>
                <option value="ada-lagu">♪ Ada lagu</option>
                <option value="tanpa-lagu">Tanpa lagu</option>
              </select>
              <span className="text-sm text-stone-500">{filtered.length} foto</span>
            </div>

            {selected.size > 0 && (
              <div className="fade-in flex flex-wrap items-center gap-2 border-b border-stone-200 bg-amber-50 px-4 py-2.5 text-sm">
                <b>{selected.size} dipilih</b>
                <button onClick={() => props.onBulkPatch([...selected], { hidden: false })} className="rounded-full bg-white px-3 py-1 ring-1 ring-stone-300">👁 Tampilkan</button>
                <button onClick={() => props.onBulkPatch([...selected], { hidden: true })} className="rounded-full bg-white px-3 py-1 ring-1 ring-stone-300">🙈 Sembunyikan</button>
                <button
                  onClick={() => {
                    if (confirm(`Hapus ${selected.size} foto terpilih?`)) {
                      props.onBulkDelete([...selected]);
                      setSelected(new Set());
                    }
                  }}
                  className="rounded-full bg-red-600 px-3 py-1 text-white"
                >
                  🗑 Hapus
                </button>
                <button onClick={() => setSelected(new Set())} className="text-stone-500 underline">Batal</button>
              </div>
            )}

            <div className="divide-y divide-stone-100">
              {filtered.length === 0 && <p className="p-10 text-center text-stone-500">Tidak ada foto yang cocok dengan filter.</p>}
              {filtered.map((m) => (
                <div key={m.id} className={`flex flex-wrap items-center gap-3 p-3 transition hover:bg-stone-50 sm:flex-nowrap ${m.hidden ? "opacity-60" : ""}`}>
                  <input type="checkbox" checked={selected.has(m.id)} onChange={() => toggleSelect(m.id)} className="h-4 w-4 shrink-0 accent-rose-600" />
                  <img src={m.src} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate font-semibold">
                      {m.title} {m.featured && "⭐"} {m.custom && <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-700">UNGGAHAN</span>}
                    </p>
                    <p className="truncate text-xs text-stone-500">
                      {formatDate(m.date)} · {CATEGORY_EMOJI[m.category]} {m.category}
                      {m.location ? ` · 📍 ${m.location}` : ""}
                    </p>
                    <p className="truncate text-xs text-stone-400">{m.note || "—"}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${m.spotifyUrl ? "bg-[#1DB954]/15 text-green-700" : "bg-stone-100 text-stone-400"}`}>
                    {m.spotifyUrl ? "♪ Spotify" : "♪ —"}
                  </span>
                  <div className="flex shrink-0 gap-1.5">
                    <button title={m.hidden ? "Tampilkan" : "Sembunyikan"} onClick={() => props.onPatch(m.id, { hidden: !m.hidden })} className="grid h-9 w-9 place-items-center rounded-full bg-stone-100 hover:bg-stone-200">
                      {m.hidden ? "🙈" : "👁️"}
                    </button>
                    <button title="Jadikan unggulan" onClick={() => props.onPatch(m.id, { featured: !m.featured })} className={`grid h-9 w-9 place-items-center rounded-full ${m.featured ? "bg-amber-400 text-white" : "bg-stone-100 hover:bg-stone-200"}`}>
                      ★
                    </button>
                    <button
                      title="Ubah"
                      onClick={() => {
                        setEditing(m);
                        setFormOpen(true);
                      }}
                      className="grid h-9 w-9 place-items-center rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100"
                    >
                      ✏️
                    </button>
                    <button
                      title="Hapus"
                      onClick={() => {
                        if (confirm(`Hapus foto "${m.title}"?`)) props.onDelete(m.id);
                      }}
                      className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-600 hover:bg-red-100"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== TAB MUSIK ===== */}
        {tab === "musik" && (
          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <div className="rounded-2xl bg-[#191414] p-5 text-white shadow-sm lg:col-span-2">
              <p className="flex items-center gap-2 font-serif text-2xl font-bold">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1DB954] text-base text-black">♪</span> Lagu Tema Album
              </p>
              <p className="mt-1 text-sm text-white/60">Lagu ini tampil sebagai pemutar musik melayang di galeri publik.</p>
              <input
                value={themeInput}
                onChange={(e) => setThemeInput(e.target.value)}
                placeholder="https://open.spotify.com/track/..."
                className={`mt-4 w-full rounded-lg border bg-white/10 px-3 py-2.5 text-sm outline-none focus:ring-2 ${isValidSpotify(themeInput) || !themeInput ? "border-white/20 focus:ring-[#1DB954]/60" : "border-red-400"}`}
              />
              {themeInput && !isValidSpotify(themeInput) && <p className="mt-1 text-xs text-red-300">Link belum dikenali.</p>}
              {isValidSpotify(themeInput) && <SpotifyEmbed url={themeInput} compact className="mt-3" showOpenLink={false} />}
              <div className="mt-4 flex gap-2">
                <button
                  disabled={!isValidSpotify(themeInput)}
                  onClick={() => {
                    props.onThemeSongChange(themeInput.trim());
                    notify("Lagu tema album diperbarui 🎵");
                  }}
                  className="rounded-full bg-[#1DB954] px-5 py-2 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-40"
                >
                  Simpan Lagu Tema
                </button>
                {themeSong && (
                  <button
                    onClick={() => {
                      setThemeInput("");
                      props.onThemeSongChange("");
                    }}
                    className="rounded-full bg-white/10 px-4 py-2 text-sm hover:bg-white/20"
                  >
                    Matikan
                  </button>
                )}
              </div>
              <div className="mt-5 rounded-xl bg-white/5 p-3 text-xs leading-relaxed text-white/60">
                <b className="text-white/90">Cara mengambil link:</b> buka aplikasi/web Spotify → cari lagu, album, atau playlist → tombol
                <b className="text-white/90"> ⋯ / Share → Copy link</b> → tempel di sini. Tanpa perlu API key atau login developer.
                Pemutaran penuh mengikuti akun Spotify pengunjung; tanpa login, Spotify memberi pratinjau.
              </div>
            </div>

            <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70 lg:col-span-3">
              <p className="font-serif text-2xl font-bold">Lagu per Foto</p>
              <p className="text-sm text-stone-500">
                {stats.lagu} dari {stats.total} foto sudah terhubung lagu. Klik “Hubungkan / Ubah” untuk menempel link Spotify.
              </p>
              <div className="mt-4 divide-y divide-stone-100">
                {memories.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 py-2.5">
                    <img src={m.src} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{m.title}</p>
                      <p className={`truncate text-xs ${m.spotifyUrl ? "text-green-600" : "text-stone-400"}`}>
                        {m.spotifyUrl ? `♪ ${m.spotifyUrl}` : "Belum ada lagu"}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setEditing(m);
                        setFormOpen(true);
                      }}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${m.spotifyUrl ? "bg-stone-100 hover:bg-stone-200" : "bg-[#1DB954] text-black hover:brightness-110"}`}
                    >
                      {m.spotifyUrl ? "Ubah" : "♪ Hubungkan"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===== TAB DATA ===== */}
        {tab === "data" && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
              <p className="font-serif text-2xl font-bold">💾 Backup & Pindah Data</p>
              <p className="mt-1 text-sm text-stone-500">Unduh semua foto (termasuk link Spotify & favorit) sebagai file JSON, lalu impor di browser/perangkat lain.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={exportData} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose">⬇ Export JSON</button>
                <button onClick={() => importRef.current?.click()} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold ring-1 ring-stone-300 hover:ring-stone-400">⬆ Import JSON</button>
                <input ref={importRef} type="file" accept="application/json" hidden onChange={(e) => handleImport(e.target.files?.[0])} />
              </div>
              {importMsg && <p className="mt-3 rounded-lg bg-stone-100 px-3 py-2 text-sm">{importMsg}</p>}
              <p className="mt-4 text-xs leading-relaxed text-stone-400">
                Catatan: data tersimpan di <b>localStorage</b> browser ini. Foto unggahan disimpan sebagai gambar terkompresi, jadi ada batas
                ukuran (±5 MB total). Untuk arsip jangka panjang, lakukan export berkala.
              </p>
            </div>
            <div className="rounded-2xl bg-red-50 p-5 shadow-sm ring-1 ring-red-200">
              <p className="font-serif text-2xl font-bold text-red-700">⚠️ Zona Berbahaya</p>
              <p className="mt-1 text-sm text-red-600/80">Kembalikan galeri ke 16 foto contoh awal. Semua unggahan, suntingan, favorit, dan lagu tema akan hilang.</p>
              <button
                onClick={() => {
                  if (confirm("Reset semua data ke awal? Tindakan ini tidak bisa dibatalkan.")) {
                    props.onReset();
                    setSelected(new Set());
                  }
                }}
                className="mt-4 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Reset ke Data Awal
              </button>
              <p className="mt-4 text-xs text-red-500">Kata sandi admin saat ini: <b>admin123</b> — ubah di file <code>src/components/AdminPanel.tsx</code> (konstanta <code>ADMIN_PASSWORD</code>).</p>
            </div>
          </div>
        )}
      </div>

      {formOpen && (
        <MemoryFormModal
          initial={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSave={(m) => {
            props.onSaveMemory(m);
            setFormOpen(false);
            setEditing(null);
            notify(editing ? `Foto "${m.title}" diperbarui ✅` : `Foto "${m.title}" ditambahkan 🎉`);
          }}
        />
      )}
    </div>
  );
}
