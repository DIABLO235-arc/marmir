import { useCallback, useEffect, useState } from "react";
import type { Memory } from "../data";
import { categoryEmoji, formatDate } from "../data";
import SpotifyEmbed from "./SpotifyEmbed";

/** Mode Bioskop: slideshow layar penuh dengan progres & kontrol. */
export default function Cinema({ items, onClose }: { items: Memory[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const m = items[index];

  const next = useCallback(() => setIndex((i) => (i + 1) % items.length), [items.length]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + items.length) % items.length), [items.length]);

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
  }, [next, prev, onClose]);

  useEffect(() => {
    if (!playing) return;
    setProgress(0);
    const start = Date.now();
    const DURATION = 5000;
    const t = setInterval(() => {
      const p = (Date.now() - start) / DURATION;
      if (p >= 1) {
        next();
      } else setProgress(p);
    }, 100);
    return () => clearInterval(t);
  }, [playing, index, next]);

  if (!m) return null;

  return (
    <div className="fade-in fixed inset-0 z-[60] flex flex-col overflow-hidden bg-black">
      <img src={m.src} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/60" />

      <div className="relative flex items-center justify-between px-4 py-3 text-white/80 sm:px-6">
        <span className="text-sm tracking-wider">
          🎬 Bioskop · {index + 1} / {items.length}
        </span>
        <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-xl transition hover:bg-white/20" aria-label="Tutup bioskop">
          ×
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-10">
        <button onClick={prev} className="absolute left-2 z-10 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/25 sm:left-6" aria-label="Sebelumnya">
          ‹
        </button>
        <figure key={m.id} className="fade-in flex max-h-full flex-col items-center">
          <img src={m.src.replace("w=900", "w=1600")} alt={m.title} className="max-h-[62vh] max-w-full rounded-lg object-contain shadow-2xl" />
          <figcaption className="mt-5 max-w-2xl text-center text-white">
            <p className="font-hand text-4xl sm:text-5xl">{m.title}</p>
            <p className="mt-1 text-xs uppercase tracking-widest text-white/60">
              {categoryEmoji(m.category)} {m.category} · {formatDate(m.date)}
              {m.location ? ` · 📍 ${m.location}` : ""}
            </p>
            {m.note && <p className="mt-2 font-serif italic text-white/85">“{m.note}”</p>}
          </figcaption>
        </figure>
        <button onClick={next} className="absolute right-2 z-10 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/25 sm:right-6" aria-label="Berikutnya">
          ›
        </button>
      </div>

      <div className="relative px-4 pb-6">
        <div className="mx-auto mb-4 flex max-w-4xl gap-1.5">
          {items.map((it, i) => (
            <button key={it.id} onClick={() => setIndex(i)} className="group relative h-1 flex-1 overflow-hidden rounded-full bg-white/20" aria-label={it.title}>
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-white transition-all"
                style={{ width: i < index ? "100%" : i === index ? `${progress * 100}%` : "0%" }}
              />
            </button>
          ))}
        </div>
        <div className="mx-auto flex max-w-4xl flex-wrap items-end justify-between gap-4">
          <div className="flex gap-2">
            <button onClick={() => setPlaying((p) => !p)} className="rounded-full bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/25">
              {playing ? "⏸ Jeda" : "▶ Putar (Spasi)"}
            </button>
            <button onClick={prev} className="rounded-full bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/25">‹ Sebelumnya</button>
            <button onClick={next} className="rounded-full bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/25">Berikutnya ›</button>
          </div>
          {m.spotifyUrl && (
            <div className="w-full max-w-sm">
              <SpotifyEmbed url={m.spotifyUrl} compact showOpenLink={false} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
