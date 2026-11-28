import { useMemo, useRef, useState } from "react";
import type { AlbumSettings, Memory } from "../data";
import { ACCENTS, DEFAULT_SETTINGS, THEME_LABELS, categoryEmoji, formatDate } from "../data";
import type { ThemeMode } from "../data";
import MemoryFormModal from "./MemoryFormModal";
import SpotifyEmbed from "./SpotifyEmbed";
import { isValidSpotify } from "../utils/spotify";
import { hasCustomPassword, resetPassword, setAdmin, setPassword, verifyPassword } from "../utils/lock";
import { useIsAdmin } from "../hooks/useIsAdmin";

type Tab = "foto" | "musik" | "album" | "html" | "data" | "keamanan";
type StatusFilter = "semua" | "tampil" | "sembunyi" | "unggulan" | "ada-lagu" | "tanpa-lagu";

export interface AdminPanelProps {
  memories: Memory[];
  favorites: Set<string>;
  settings: AlbumSettings;
  categories: string[];
  onClose: () => void;
  onSaveMemory: (m: Memory) => void;
  onSaveMany: (ms: Memory[]) => void;
  onDelete: (id: string) => void;
  onPatch: (id: string, patch: Partial<Memory>) => void;
  onBulkPatch: (ids: string[], patch: Partial<Memory>) => void;
  onBulkDelete: (ids: string[]) => void;
  onSettingsChange: (patch: Partial<AlbumSettings>) => void;
  onReset: () => void;
  onImport: (data: unknown) => boolean;
  notify: (msg: string) => void;
}

const inputCls =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-rose focus:ring-2 focus:ring-rose/20";
const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500";

export default function AdminPanel(props: AdminPanelProps) {
  const { memories, favorites, settings, categories, onClose, notify } = props;
  const authed = useIsAdmin();
  const [password, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [checking, setChecking] = useState(false);
  const [tab, setTab] = useState<Tab>("foto");
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("Semua");
  const [status, setStatus] = useState<StatusFilter>("semua");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Memory | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [themeInput, setThemeInput] = useState(settings.themeSong);
  const [importMsg, setImportMsg] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  /* ---------- form pengaturan album (tab Album) ---------- */
  const [albumForm, setAlbumForm] = useState<AlbumSettings>(settings);
  const setAlbum = (patch: Partial<AlbumSettings>) => setAlbumForm((f) => ({ ...f, ...patch }));

  /* ---------- form HTML (tab HTML) ---------- */
  const [htmlForm, setHtmlForm] = useState({ aboutHtml: settings.aboutHtml, footerHtml: settings.footerHtml, customHtml: settings.customHtml });

  /* ---------- keamanan ---------- */
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");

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

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    const ok = await verifyPassword(password);
    setChecking(false);
    if (ok) {
      setAdmin(true);
      setLoginError("");
      notify("Selamat datang, Admin 👋");
    } else {
      setLoginError("Kata sandi salah. Coba lagi.");
    }
  };

  const logout = () => {
    setAdmin(false);
    onClose();
  };

  const exportData = () => {
    const payload = {
      app: "marmir_life",
      version: 3,
      exportedAt: new Date().toISOString(),
      memories,
      favorites: [...favorites],
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "marmir_life-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
    notify("Backup berhasil diunduh ⬇️");
  };

  const downloadHtml = () => {
    const html = "<!doctype html>\n" + document.documentElement.outerHTML;
    const blob = new Blob([html], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "marmir_life.html";
    a.click();
    URL.revokeObjectURL(a.href);
    notify("File HTML album diunduh ⬇️");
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

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await verifyPassword(curPw))) return setPwMsg("❌ Kata sandi saat ini salah.");
    if (newPw.length < 6) return setPwMsg("❌ Kata sandi baru minimal 6 karakter.");
    if (newPw !== confirmPw) return setPwMsg("❌ Konfirmasi kata sandi tidak cocok.");
    await setPassword(newPw);
    setCurPw("");
    setNewPw("");
    setConfirmPw("");
    setPwMsg("✅ Kata sandi berhasil diganti.");
    notify("Kata sandi admin diperbarui 🔐");
  };

  /* ---------- LOGIN ---------- */
  if (!authed) {
    return (
      <div className="fade-in fixed inset-0 z-50 grid place-items-center bg-[#1d1714]/70 p-4 backdrop-blur-sm" onClick={onClose}>
        <form onSubmit={login} onClick={(e) => e.stopPropagation()} className="fade-up w-full max-w-sm rounded-2xl bg-paper p-8 shadow-2xl">
          <div className="text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ink text-3xl text-white">🔐</div>
            <h2 className="mt-4 font-serif text-3xl font-extrabold">Admin {settings.albumTitle}</h2>
            <p className="mt-1 text-sm text-stone-500">Hanya admin yang bisa menambah foto &amp; mengubah album. Masuk dulu ya.</p>
          </div>
          <label className="mt-6 block">
            <span className={labelCls}>Kata sandi admin</span>
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="••••••••"
              className={inputCls}
            />
          </label>
          {loginError && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{loginError}</p>}
          <button disabled={checking} className="mt-5 w-full rounded-full bg-ink py-3 font-semibold text-white transition hover:bg-rose disabled:opacity-50">
            {checking ? "Memeriksa…" : "Masuk ke Panel →"}
          </button>
          <button type="button" onClick={onClose} className="mt-2 w-full rounded-full py-2 text-sm text-stone-500 hover:bg-stone-100">
            Kembali ke galeri
          </button>
          {!hasCustomPassword() && (
            <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-700">
              Kata sandi bawaan: <b>admin123</b>
              <br />
              Ganti di tab 🔐 Keamanan setelah masuk.
            </p>
          )}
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

  const toggle = (key: "showSoundtrack" | "showAbout" | "showQuote" | "showStats", label: string) => (
    <label key={key} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-stone-50 px-4 py-3 text-sm ring-1 ring-stone-200">
      <span>{label}</span>
      <input type="checkbox" checked={albumForm[key]} onChange={(e) => setAlbum({ [key]: e.target.checked })} className="h-5 w-5 accent-rose-600" />
    </label>
  );

  return (
    <div className="fade-in fixed inset-0 z-50 overflow-y-auto bg-cream">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-xl text-white">⚙️</span>
            <div>
              <p className="font-serif text-xl font-extrabold leading-none">Admin Panel · {settings.albumTitle}</p>
              <p className="text-xs text-stone-500">Album {settings.owner} · mode pengelola aktif</p>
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
            {categories.map((c) => {
              const n = memories.filter((m) => m.category === c).length;
              const pct = stats.total ? Math.round((n / stats.total) * 100) : 0;
              return (
                <div key={c}>
                  <p className="flex justify-between text-sm">
                    <span>
                      {categoryEmoji(c)} {c}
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
          <div className="flex flex-wrap gap-2">
            {tabBtn("foto", "🖼️ Kelola Foto")}
            {tabBtn("musik", "♪ Musik & Spotify")}
            {tabBtn("album", "🎨 Album")}
            {tabBtn("html", "🧱 HTML & Konten")}
            {tabBtn("data", "💾 Data & Backup")}
            {tabBtn("keamanan", "🔐 Keamanan")}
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
                {categories.map((c) => (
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
                      {formatDate(m.date)} · {categoryEmoji(m.category)} {m.category}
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
                    props.onSettingsChange({ themeSong: themeInput.trim() });
                    notify("Lagu tema album diperbarui 🎵");
                  }}
                  className="rounded-full bg-[#1DB954] px-5 py-2 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-40"
                >
                  Simpan Lagu Tema
                </button>
                {settings.themeSong && (
                  <button
                    onClick={() => {
                      setThemeInput("");
                      props.onSettingsChange({ themeSong: "" });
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

        {/* ===== TAB ALBUM ===== */}
        {tab === "album" && (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
              <p className="font-serif text-2xl font-bold">🎨 Identitas Album</p>
              <p className="text-sm text-stone-500">Nama album, pemilik, dan tanggal jadian Mario &amp; Miranda.</p>
              <div className="mt-4 space-y-4">
                <label className="block">
                  <span className={labelCls}>Nama album</span>
                  <input className={inputCls} value={albumForm.albumTitle} onChange={(e) => setAlbum({ albumTitle: e.target.value })} placeholder="marmir_life" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className={labelCls}>Pemilik album</span>
                    <input className={inputCls} value={albumForm.owner} onChange={(e) => setAlbum({ owner: e.target.value })} placeholder="Mario & Miranda" />
                  </label>
                  <label className="block">
                    <span className={labelCls}>Tanggal jadian</span>
                    <input type="date" className={inputCls} value={albumForm.anniversary} onChange={(e) => setAlbum({ anniversary: e.target.value })} />
                  </label>
                </div>
                <label className="block">
                  <span className={labelCls}>Baris tulisan tangan (hero)</span>
                  <input className={inputCls} value={albumForm.heroKicker} onChange={(e) => setAlbum({ heroKicker: e.target.value })} />
                </label>
                <label className="block">
                  <span className={labelCls}>Judul besar (hero)</span>
                  <input className={inputCls} value={albumForm.heroTitle} onChange={(e) => setAlbum({ heroTitle: e.target.value })} />
                </label>
                <label className="block">
                  <span className={labelCls}>Deskripsi (hero)</span>
                  <textarea className={inputCls + " min-h-24 resize-y"} value={albumForm.heroSubtitle} onChange={(e) => setAlbum({ heroSubtitle: e.target.value })} />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className={labelCls}>Kutipan penutup</span>
                    <input className={inputCls} value={albumForm.quote} onChange={(e) => setAlbum({ quote: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className={labelCls}>Penulis kutipan</span>
                    <input className={inputCls} value={albumForm.quoteAuthor} onChange={(e) => setAlbum({ quoteAuthor: e.target.value })} />
                  </label>
                </div>
                <label className="block">
                  <span className={labelCls}>Judul bagian “Tentang”</span>
                  <input className={inputCls} value={albumForm.aboutTitle} onChange={(e) => setAlbum({ aboutTitle: e.target.value })} />
                </label>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
                <p className="font-serif text-2xl font-bold">🎨 Tampilan</p>
                <p className="text-sm text-stone-500">Mode gelap/terang &amp; warna aksen album.</p>
                <div className="mt-4">
                  <span className={labelCls}>Mode tampilan</span>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(THEME_LABELS) as ThemeMode[]).map((t) => (
                      <button
                        key={t}
                        onClick={() => setAlbum({ theme: t })}
                        className={`rounded-full px-4 py-2 text-sm font-medium transition ${albumForm.theme === t ? "bg-ink text-white" : "bg-stone-100 hover:bg-stone-200"}`}
                      >
                        {THEME_LABELS[t]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-4">
                  <span className={labelCls}>Warna aksen</span>
                  <div className="flex flex-wrap gap-2">
                    {ACCENTS.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setAlbum({ accent: a.value })}
                        title={a.label}
                        className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition ${albumForm.accent === a.value ? "bg-ink text-white" : "bg-stone-100 hover:bg-stone-200"}`}
                      >
                        <span className="h-4 w-4 rounded-full ring-1 ring-black/10" style={{ background: a.value }} />
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
                <p className="font-serif text-2xl font-bold">👁 Bagian yang Tampil</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {toggle("showSoundtrack", "🎧 Soundtrack")}
                  {toggle("showAbout", "🌿 Tentang Kami")}
                  {toggle("showQuote", "💬 Kutipan penutup")}
                  {toggle("showStats", "📊 Statistik hero")}
                </div>
              </div>

              <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
                <p className="font-serif text-2xl font-bold">🏷 Kategori Foto</p>
                <p className="text-sm text-stone-500">Tambah kategori baru untuk foto (mis. “Ulang Tahun”, “Kuliner”).</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <span key={c} className="flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 text-sm">
                      {categoryEmoji(c)} {c}
                      {settings.customCategories.includes(c) && (
                        <button
                          onClick={() => props.onSettingsChange({ customCategories: settings.customCategories.filter((x) => x !== c) })}
                          className="text-red-500 hover:text-red-700"
                          title="Hapus kategori"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <CategoryAdder
                  onAdd={(name) => {
                    if (!name || categories.includes(name)) return;
                    props.onSettingsChange({ customCategories: [...settings.customCategories, name] });
                    notify(`Kategori “${name}” ditambahkan 🏷`);
                  }}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    props.onSettingsChange(albumForm);
                    notify("Pengaturan album disimpan 🎨");
                  }}
                  className="rounded-full bg-rose px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose/30 hover:brightness-110"
                >
                  💾 Simpan Pengaturan Album
                </button>
                <button
                  onClick={() => {
                    setAlbumForm(settings);
                    notify("Perubahan dibatalkan");
                  }}
                  className="rounded-full bg-white px-5 py-2.5 text-sm font-medium ring-1 ring-stone-300 hover:ring-stone-400"
                >
                  Batalkan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===== TAB HTML ===== */}
        {tab === "html" && (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
              <p className="font-serif text-2xl font-bold">🧱 Atur HTML Album</p>
              <p className="text-sm text-stone-500">
                Tempat mengatur HTML halaman: isi bagian “Tentang”, footer, dan blok HTML bebas (pengumuman, ucapan, dll). Boleh pakai tag seperti
                <code className="rounded bg-stone-100 px-1">&lt;p&gt;</code>, <code className="rounded bg-stone-100 px-1">&lt;b&gt;</code>,{" "}
                <code className="rounded bg-stone-100 px-1">&lt;a href&gt;</code>, <code className="rounded bg-stone-100 px-1">&lt;ul&gt;</code>. Pratinjau tampil di samping.
              </p>
              <div className="mt-4 space-y-4">
                <label className="block">
                  <span className={labelCls}>HTML bagian “Tentang Kami”</span>
                  <textarea
                    className={inputCls + " min-h-32 font-mono text-xs resize-y"}
                    value={htmlForm.aboutHtml}
                    onChange={(e) => setHtmlForm({ ...htmlForm, aboutHtml: e.target.value })}
                    spellCheck={false}
                  />
                </label>
                <label className="block">
                  <span className={labelCls}>HTML footer</span>
                  <textarea
                    className={inputCls + " min-h-16 font-mono text-xs resize-y"}
                    value={htmlForm.footerHtml}
                    onChange={(e) => setHtmlForm({ ...htmlForm, footerHtml: e.target.value })}
                    spellCheck={false}
                  />
                </label>
                <label className="block">
                  <span className={labelCls}>Blok HTML bebas (disisipkan sebelum footer)</span>
                  <textarea
                    className={inputCls + " min-h-24 font-mono text-xs resize-y"}
                    value={htmlForm.customHtml}
                    onChange={(e) => setHtmlForm({ ...htmlForm, customHtml: e.target.value })}
                    placeholder={'<div style="text-align:center">🎉 Selamat ulang tahun, Miranda!</div>'}
                    spellCheck={false}
                  />
                </label>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    props.onSettingsChange(htmlForm);
                    notify("HTML album disimpan 🧱");
                  }}
                  className="rounded-full bg-rose px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose/30 hover:brightness-110"
                >
                  💾 Simpan HTML
                </button>
                <button
                  onClick={() => {
                    setHtmlForm({ aboutHtml: DEFAULT_SETTINGS.aboutHtml, footerHtml: DEFAULT_SETTINGS.footerHtml, customHtml: "" });
                    notify("HTML dikembalikan ke bawaan");
                  }}
                  className="rounded-full bg-white px-5 py-2.5 text-sm font-medium ring-1 ring-stone-300 hover:ring-stone-400"
                >
                  Reset HTML
                </button>
                <button onClick={downloadHtml} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose">
                  ⬇ Unduh File HTML Album
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-stone-400">
                “Unduh File HTML Album” mengunduh salinan halaman saat ini sebagai <b>marmir_life.html</b> — satu file yang bisa dibagikan atau dibuka
                langsung di browser. Untuk build ulang dari kode sumber, jalankan <code>npm run build</code>.
              </p>
            </div>

            <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
              <p className="font-serif text-2xl font-bold">👀 Pratinjau Langsung</p>
              <div className="mt-4 space-y-4">
                <div className="rounded-xl bg-stone-50 p-4 ring-1 ring-stone-200">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Tentang Kami</p>
                  <div className="html-content text-sm" dangerouslySetInnerHTML={{ __html: htmlForm.aboutHtml }} />
                </div>
                <div className="rounded-xl bg-stone-50 p-4 ring-1 ring-stone-200">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Blok HTML bebas</p>
                  {htmlForm.customHtml ? (
                    <div className="html-content text-sm" dangerouslySetInnerHTML={{ __html: htmlForm.customHtml }} />
                  ) : (
                    <p className="text-sm italic text-stone-400">(kosong — tidak ada blok tambahan)</p>
                  )}
                </div>
                <div className="rounded-xl bg-stone-50 p-4 ring-1 ring-stone-200">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Footer</p>
                  <div className="html-content text-sm" dangerouslySetInnerHTML={{ __html: htmlForm.footerHtml }} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== TAB DATA ===== */}
        {tab === "data" && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
              <p className="font-serif text-2xl font-bold">💾 Backup &amp; Pindah Data</p>
              <p className="mt-1 text-sm text-stone-500">Unduh semua foto, favorit, dan pengaturan album sebagai file JSON, lalu impor di browser/perangkat lain.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={exportData} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose">⬇ Export JSON</button>
                <button onClick={() => importRef.current?.click()} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold ring-1 ring-stone-300 hover:ring-stone-400">⬆ Import JSON</button>
                <input ref={importRef} type="file" accept="application/json" hidden onChange={(e) => handleImport(e.target.files?.[0])} />
              </div>
              {importMsg && <p className="mt-3 rounded-lg bg-stone-100 px-3 py-2 text-sm">{importMsg}</p>}
              <p className="mt-4 text-xs leading-relaxed text-stone-400">
                Catatan: data tersimpan di <b>localStorage</b> browser ini. Foto unggahan disimpan sebagai gambar terkompresi, jadi ada batas ukuran (±5 MB
                total). Untuk arsip jangka panjang, lakukan export berkala.
              </p>
            </div>
            <div className="rounded-2xl bg-red-50 p-5 shadow-sm ring-1 ring-red-200">
              <p className="font-serif text-2xl font-bold text-red-700">⚠️ Zona Berbahaya</p>
              <p className="mt-1 text-sm text-red-600/80">
                Kembalikan galeri ke {DEFAULT_SETTINGS ? "16" : ""} foto contoh kisah Mario &amp; Miranda. Semua unggahan, suntingan, favorit, dan pengaturan album akan hilang.
              </p>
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
            </div>
          </div>
        )}

        {/* ===== TAB KEAMANAN ===== */}
        {tab === "keamanan" && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <form onSubmit={changePassword} className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
              <p className="font-serif text-2xl font-bold">🔐 Ganti Kata Sandi Admin</p>
              <p className="mt-1 text-sm text-stone-500">
                Kata sandi saat ini: {hasCustomPassword() ? <b>kustom (sudah diganti)</b> : <b>bawaan (admin123)</b>}. Sesi admin berakhir saat tab ditutup.
              </p>
              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className={labelCls}>Kata sandi saat ini</span>
                  <input type="password" className={inputCls} value={curPw} onChange={(e) => setCurPw(e.target.value)} required />
                </label>
                <label className="block">
                  <span className={labelCls}>Kata sandi baru (min. 6 karakter)</span>
                  <input type="password" className={inputCls} value={newPw} onChange={(e) => setNewPw(e.target.value)} required />
                </label>
                <label className="block">
                  <span className={labelCls}>Konfirmasi kata sandi baru</span>
                  <input type="password" className={inputCls} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required />
                </label>
              </div>
              {pwMsg && <p className="mt-3 rounded-lg bg-stone-100 px-3 py-2 text-sm">{pwMsg}</p>}
              <button className="mt-4 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose">Simpan Kata Sandi Baru</button>
            </form>

            <div className="rounded-2xl bg-paper p-5 shadow-sm ring-1 ring-stone-200/70">
              <p className="font-serif text-2xl font-bold">🛡 Sesi &amp; Akses</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-stone-600">
                <li>Hanya admin yang bisa <b>menambah, mengubah, dan menghapus foto</b>.</li>
                <li>Favorit juga khusus admin — tamu yang menekan tombol favorit akan diminta masuk.</li>
                <li>Sesi tersimpan di <b>sessionStorage</b>: otomatis keluar saat tab ditutup.</li>
                <li>Pengaman ini mencegah iseng di sisi klien, <b>bukan</b> keamanan server. Untuk keamanan nyata, gunakan server + autentikasi.</li>
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={logout} className="rounded-full bg-red-50 px-5 py-2.5 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-100">
                  Keluar dari Admin
                </button>
                {hasCustomPassword() && (
                  <button
                    onClick={() => {
                      if (confirm("Kembalikan kata sandi ke bawaan (admin123)?")) {
                        resetPassword();
                        notify("Kata sandi dikembalikan ke bawaan (admin123) 🔑");
                      }
                    }}
                    className="rounded-full bg-white px-5 py-2.5 text-sm font-medium ring-1 ring-stone-300 hover:ring-stone-400"
                  >
                    Reset Kata Sandi ke Bawaan
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {formOpen && (
        <MemoryFormModal
          initial={editing}
          categories={categories}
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
          onSaveMany={(ms) => {
            props.onSaveMany(ms);
            setFormOpen(false);
            setEditing(null);
            notify(`${ms.length} foto ditambahkan 🎉`);
          }}
        />
      )}
    </div>
  );
}

function CategoryAdder({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onAdd(name.trim());
        setName("");
      }}
    >
      <input
        className="flex-1 rounded-full border border-stone-300 px-4 py-2 text-sm outline-none focus:border-rose"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nama kategori baru…"
      />
      <button className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-rose">+ Tambah</button>
    </form>
  );
}
