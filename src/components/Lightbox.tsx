import { useEffect, useState } from "react";
import type { Memory } from "../data";
import { categoryEmoji, formatDate } from "../data";
import SpotifyEmbed from "./SpotifyEmbed";
import { downloadPolaroid, sharePolaroid } from "../utils/shareCard";

interface Props {
  items: Memory[];
  index: number;
  favorites: Set<string>;
  isAdmin: boolean;
  onClose: () => void;
  onChange: (i: number) => void;
  onToggleFav: (id: string) => void;
  onLocked: () => void;
  notify: (msg: string) => void;
}

export default function Lightbox({ items, index, favorites, isAdmin, onClose, onChange, onToggleFav, onLocked, notify }: Props) {
  const m = items[index];
  const [playing, setPlaying] = useState(false);

  const next = () => onChange((index + 1) % items.length);
  const prev = () => onChange((index - 1 + items.length) % items.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  });

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(next, 3500);
    return () => clearTimeout(t);
  });

  if (!m) return null;
  const fav = favorites.has(m.id);

  const handleShare = async () => {
    try {
      const r = await sharePolaroid(m);
      notify(r === "shared" ? "Kartu kenangan dibagikan 📤" : "Kartu kenangan diunduh ⬇️");
    } catch {
      notify("Gagal membuat kartu — foto mungkin dilindungi CORS.");
    }
  };

  const handleDownload = async () => {
    try {
      await downloadPolaroid(m);
      notify("Kartu polaroid diunduh ⬇️");
    } catch {
      notify("Gagal membuat kartu — foto mungkin dilindungi CORS.");
    }
  };

  return (
    <div className="fade-in fixed inset-0 z-50 flex flex-col bg-[#1d1714]/95 backdrop-blur-sm" onClick={onClose}>
      <div className="flex items-center justify-between px-4 py-3 text-white/80 sm:px-6" onClick={(e) => e.stopPropagation()}>
        <span className="text-sm tracking-wider">
          {index + 1} / {items.length}
        </span>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="rounded-full bg-white/10 px-4 py-2 text-sm transition hover:bg-white/20"
          >
            {playing ? "⏸ Jeda" : "▶ Slideshow"}
          </button>
          <button
            onClick={() => (isAdmin ? onToggleFav(m.id) : onLocked())}
            className={`rounded-full px-4 py-2 text-sm transition ${fav ? "bg-rose text-white" : "bg-white/10 hover:bg-white/20"}`}
            title={isAdmin ? "Favorit" : "Favorit — khusus admin 🔒"}
          >
            {fav ? "♥ Favorit" : isAdmin ? "♡ Favorit" : "🔒 Favorit"}
          </button>
          <button onClick={handleShare} className="rounded-full bg-white/10 px-4 py-2 text-sm transition hover:bg-white/20">
            📤 Bagikan
          </button>
          <button onClick={handleDownload} className="rounded-full bg-white/10 px-4 py-2 text-sm transition hover:bg-white/20">
            ⬇ Unduh
          </button>
          <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-xl transition hover:bg-white/20" aria-label="Tutup">
            ×
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 sm:px-20">
        <button
          onClick={(e) => { e.stopPropagation(); prev(); }}
          className="absolute left-2 z-10 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/25 sm:left-6"
          aria-label="Sebelumnya"
        >
          ‹
        </button>
        <div key={m.id} className="fade-in flex max-h-full w-full max-w-3xl flex-col items-center overflow-y-auto bg-paper p-3 pb-5 shadow-2xl sm:p-4 sm:pb-6" onClick={(e) => e.stopPropagation()}>
          <img src={m.src.replace("w=900", "w=1600")} alt={m.title} className={`${m.spotifyUrl ? "max-h-[42vh]" : "max-h-[60vh]"} max-w-full shrink-0 object-contain`} />
          <div className="mt-4 w-full max-w-xl px-2 text-center">
            <p className="font-hand text-3xl text-ink sm:text-4xl">{m.title}</p>
            <p className="mt-1 text-xs uppercase tracking-widest text-stone-500">
              {categoryEmoji(m.category)} {m.category} · {formatDate(m.date)}
              {m.location ? ` · 📍 ${m.location}` : ""}
            </p>
            {m.note && <p className="mt-2 font-serif italic text-stone-600">“{m.note}”</p>}
            {m.spotifyUrl && (
              <div className="mt-4 text-left">
                <p className="mb-2 text-center font-hand text-2xl text-stone-600">🎵 lagu untuk momen ini</p>
                <SpotifyEmbed url={m.spotifyUrl} compact />
              </div>
            )}
          </div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); next(); }}
          className="absolute right-2 z-10 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/25 sm:right-6"
          aria-label="Berikutnya"
        >
          ›
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto px-4 py-4 sm:justify-center" onClick={(e) => e.stopPropagation()}>
        {items.map((it, i) => (
          <button
            key={it.id}
            onClick={() => onChange(i)}
            className={`h-14 w-14 shrink-0 overflow-hidden rounded transition ${i === index ? "ring-2 ring-white opacity-100" : "opacity-40 hover:opacity-80"}`}
          >
            <img src={it.src} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
