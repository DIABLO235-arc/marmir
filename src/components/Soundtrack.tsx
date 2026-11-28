import { useState } from "react";
import type { Memory } from "../data";
import { formatDate } from "../data";
import PreviewPlayer from "./PreviewPlayer";
import SpotifyEmbed from "./SpotifyEmbed";

/** Bagian Soundtrack: semua lagu kenangan dalam satu daftar putar. */
export default function Soundtrack({ memories, onOpen }: { memories: Memory[]; onOpen: (id: string) => void }) {
  const songs = memories.filter((m) => m.spotifyUrl);
  const [showFull, setShowFull] = useState(false);

  if (songs.length === 0) return null;

  return (
    <section id="soundtrack" className="scroll-mt-24 border-y border-line bg-surface-2/50">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-hand text-3xl text-rose">putar kenanganmu 🎧</p>
            <h2 className="font-serif text-4xl font-extrabold">Soundtrack Mario &amp; Miranda</h2>
            <p className="mt-2 max-w-xl text-stone-600">
              {songs.length} lagu untuk {songs.length} momen. Klik ▶ untuk mendengar pratinjau 30 detik — tanpa perlu login Spotify.
            </p>
          </div>
          <button
            onClick={() => setShowFull((v) => !v)}
            className="rounded-full bg-white px-4 py-2 text-sm font-medium ring-1 ring-line transition hover:ring-softer"
          >
            {showFull ? "Sembunyikan pemutar Spotify lengkap" : "♪ Pemutar Spotify lengkap ▾"}
          </button>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {songs.map((m) => (
            <div key={m.id} className="fade-up rounded-2xl bg-paper p-3 shadow-sm ring-1 ring-line/60">
              <button onClick={() => onOpen(m.id)} className="group mb-3 flex w-full items-center gap-3 text-left">
                <img src={m.src} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0">
                  <span className="block truncate font-hand text-2xl leading-tight">{m.title}</span>
                  <span className="block text-xs uppercase tracking-widest text-stone-500">{formatDate(m.date)}</span>
                </span>
              </button>
              <PreviewPlayer spotifyUrl={m.spotifyUrl!} fallbackTitle={m.title} />
            </div>
          ))}
        </div>

        {showFull && (
          <div className="fade-up mt-8 grid gap-4 md:grid-cols-2">
            {songs.slice(0, 6).map((m) => (
              <SpotifyEmbed key={m.id} url={m.spotifyUrl} compact title={`Lagu ${m.title}`} showOpenLink={false} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
