import { useRef, useState } from "react";
import type { Category, Memory } from "../data";
import { categoryEmoji } from "../data";
import SpotifyEmbed from "./SpotifyEmbed";
import { SPOTIFY_SUGGESTIONS, isValidSpotify, parseSpotify } from "../utils/spotify";

interface Props {
  /** Jika diisi = mode edit, jika null = tambah baru */
  initial?: Memory | null;
  categories: Category[];
  onClose: () => void;
  onSave: (m: Memory) => void;
  onSaveMany?: (ms: Memory[]) => void;
}

function resizeImage(file: File, max = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

interface Picked {
  src: string;
  name: string;
}

export default function MemoryFormModal({ initial, categories, onClose, onSave, onSaveMany }: Props) {
  const editing = Boolean(initial);
  const [files, setFiles] = useState<Picked[]>(initial ? [{ src: initial.src, name: initial.title }] : []);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [date, setDate] = useState(initial?.date ?? new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<Category>(initial?.category ?? categories[0] ?? "Kencan");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [spotifyUrl, setSpotifyUrl] = useState(initial?.spotifyUrl ?? "");
  const [hidden, setHidden] = useState(initial?.hidden ?? false);
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const src = files[0]?.src ?? "";
  const spotifyOk = spotifyUrl.trim() === "" || isValidSpotify(spotifyUrl);

  const handleFiles = async (list?: FileList | File[]) => {
    if (!list) return;
    const images = [...list].filter((f) => f.type.startsWith("image/"));
    if (!images.length) return;
    setLoading(true);
    try {
      const picked: Picked[] = [];
      for (const f of images) {
        picked.push({ src: await resizeImage(f), name: f.name.replace(/\.[^.]+$/, "").slice(0, 40) });
      }
      setFiles((prev) => [...prev, ...picked]);
      if (!title && picked[0]) setTitle(picked[0].name);
    } finally {
      setLoading(false);
    }
  };

  const base = {
    date,
    category,
    location: location.trim() || undefined,
    note: note.trim(),
    spotifyUrl: spotifyUrl.trim() || undefined,
    hidden,
    featured,
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!src || !title.trim() || !spotifyOk) return;
    if (editing && initial) {
      onSave({ ...initial, ...base, src, title: title.trim(), custom: initial.custom ?? true });
      return;
    }
    if (files.length > 1 && onSaveMany) {
      onSaveMany(
        files.map((f, i) => ({
          ...base,
          id: "u" + Date.now() + "-" + i,
          src: f.src,
          title: i === 0 ? title.trim() : f.name || title.trim(),
          custom: true,
        }))
      );
      return;
    }
    onSave({ ...base, id: "u" + Date.now(), src, title: title.trim(), custom: true });
  };

  const field =
    "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-rose focus:ring-2 focus:ring-rose/20";

  return (
    <div className="fade-in fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="fade-up max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-paper p-6 shadow-2xl sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="font-serif text-3xl font-extrabold">{editing ? "Ubah Kenangan" : "Tambah Kenangan"}</h2>
            <p className="font-hand text-xl text-stone-500">
              {editing ? "perbarui cerita & lagunya 🎵" : "abadikan momen Mario & Miranda ✨"}
            </p>
            {!editing && (
              <p className="mt-1 text-xs text-stone-400">Boleh pilih banyak foto sekaligus — semuanya tersimpan dengan kategori & tanggal yang sama.</p>
            )}
          </div>
          <button type="button" onClick={onClose} className="text-3xl leading-none text-stone-400 hover:text-ink">
            ×
          </button>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`relative grid aspect-[4/5] cursor-pointer place-items-center overflow-hidden rounded-xl border-2 border-dashed transition ${
                dragging ? "border-rose bg-rose/5" : "border-stone-300 bg-stone-50 hover:border-stone-400"
              }`}
            >
              {src ? (
                <>
                  <img src={src} alt="preview" className="absolute inset-0 h-full w-full object-cover" />
                  <span className="absolute bottom-2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">Klik untuk tambah foto lain</span>
                </>
              ) : (
                <div className="p-4 text-center text-stone-500">
                  <div className="text-4xl">{loading ? "⏳" : "📷"}</div>
                  <p className="mt-2 text-sm font-medium">{loading ? "Memproses..." : "Klik atau seret foto ke sini"}</p>
                  <p className="text-xs">JPG, PNG, WEBP — boleh banyak sekaligus</p>
                </div>
              )}
              <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => handleFiles(e.target.files ?? undefined)} />
            </div>

            {files.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {files.map((f, i) => (
                  <div key={i} className="group relative h-16 w-16 overflow-hidden rounded-lg ring-1 ring-stone-300">
                    <img src={f.src} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                      className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-[11px] text-white opacity-0 transition group-hover:opacity-100"
                      aria-label="Hapus foto ini"
                    >
                      ×
                    </button>
                    {i === 0 && <span className="absolute bottom-0.5 left-0.5 rounded bg-black/60 px-1 text-[9px] text-white">1</span>}
                  </div>
                ))}
              </div>
            )}

            <label className="mt-3 block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">atau URL foto (untuk foto pertama)</span>
              <input
                className={field}
                value={src.startsWith("data:") ? "" : src}
                onChange={(e) => setFiles(e.target.value ? [{ src: e.target.value, name: title || "Kenangan baru" }] : [])}
                placeholder="https://..."
              />
            </label>

            <div className="mt-4 flex flex-wrap gap-4 rounded-xl bg-stone-100 p-3 text-sm">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={!hidden} onChange={(e) => setHidden(!e.target.checked)} className="h-4 w-4 accent-emerald-600" />
                Tampil di galeri
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="h-4 w-4 accent-amber-500" />
                ⭐ Unggulan (hero)
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">Judul *</span>
              <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Kencan pertama di kafe" required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">Tanggal</span>
                <input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">Lokasi</span>
                <input className={field} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Opsional" />
              </label>
            </div>
            <div>
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">Kategori</span>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setCategory(c)}
                    className={`rounded-full px-3 py-1.5 text-sm transition ${category === c ? "bg-ink text-white" : "bg-stone-100 hover:bg-stone-200"}`}
                  >
                    {categoryEmoji(c)} {c}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">Catatan / cerita</span>
              <textarea
                className={field + " min-h-20 resize-none"}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ceritakan sedikit tentang momen Mario & Miranda ini..."
              />
            </label>

            {/* Spotify */}
            <div className="rounded-xl border border-[#1DB954]/40 bg-[#191414] p-3.5 text-white">
              <label className="block">
                <span className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1DB954]">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-[#1DB954] text-[11px] text-black">♪</span>
                  Lagu Spotify untuk foto ini
                </span>
                <input
                  className={`w-full rounded-lg border bg-white/10 px-3 py-2 text-sm text-white placeholder-white/40 outline-none transition focus:ring-2 ${
                    spotifyOk ? "border-white/20 focus:ring-[#1DB954]/50" : "border-red-400 focus:ring-red-400/50"
                  }`}
                  value={spotifyUrl}
                  onChange={(e) => setSpotifyUrl(e.target.value)}
                  placeholder="Tempel link dari Spotify: open.spotify.com/track/..."
                />
              </label>
              <p className="mt-1.5 text-[11px] leading-relaxed text-white/50">
                Cara: buka Spotify → pilih lagu/playlist → <b className="text-white/80">Share → Copy link</b> → tempel di sini.
                {!spotifyOk && <span className="block font-semibold text-red-300">Link belum dikenali. Pastikan link dari open.spotify.com.</span>}
                {spotifyOk && parseSpotify(spotifyUrl) && <span className="block text-[#1DB954]">✓ Link dikenali — player siap tampil.</span>}
              </p>
              {spotifyOk && spotifyUrl && <SpotifyEmbed url={spotifyUrl} compact className="mt-2" showOpenLink={false} />}
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] uppercase tracking-wider text-white/40">Pilih cepat:</p>
                <div className="flex flex-wrap gap-1.5">
                  {SPOTIFY_SUGGESTIONS.map((s) => (
                    <button
                      type="button"
                      key={s.url}
                      onClick={() => setSpotifyUrl(s.url)}
                      className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                        spotifyUrl === s.url ? "bg-[#1DB954] font-semibold text-black" : "bg-white/10 text-white/80 hover:bg-white/20"
                      }`}
                      title={`${s.artist} · ${s.mood}`}
                    >
                      ♪ {s.title}
                    </button>
                  ))}
                  {spotifyUrl && (
                    <button type="button" onClick={() => setSpotifyUrl("")} className="rounded-full bg-red-500/20 px-2.5 py-1 text-[11px] text-red-200 hover:bg-red-500/30">
                      ✕ Lepas lagu
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-100">
            Batal
          </button>
          <button
            type="submit"
            disabled={!src || !title.trim() || !spotifyOk}
            className="rounded-full bg-rose px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {editing ? "Simpan Perubahan" : files.length > 1 ? `Simpan ${files.length} Foto` : "Simpan Kenangan"}
          </button>
        </div>
      </form>
    </div>
  );
}
