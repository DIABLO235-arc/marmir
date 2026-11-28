import { useEffect, useRef, useState } from "react";
import { spotifyOpenUrl } from "../utils/spotify";

interface Meta {
  title: string;
  artist: string;
  cover?: string;
}

/**
 * Pemutar pratinjau 30 detik yang bersuara tanpa login:
 * 1. Spotify oEmbed → judul, artis, sampul resmi.
 * 2. iTunes Search API → berkas pratinjau (MP4/AAC) yang boleh diputar bebas.
 * Diputar lewat <audio> HTML5. Bila tidak ditemukan, tampilkan tombol Spotify.
 */
export default function PreviewPlayer({ spotifyUrl, fallbackTitle }: { spotifyUrl: string; fallbackTitle?: string }) {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setMeta(null);
    setPreview(null);
    setPlaying(false);

    (async () => {
      try {
        const oembed = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`).then((r) => r.json());
        if (cancelled) return;
        const m: Meta = {
          title: oembed.title ?? fallbackTitle ?? "Lagu kenangan",
          artist: oembed.author_name ?? "",
          cover: oembed.thumbnail_url,
        };
        setMeta(m);

        const term = encodeURIComponent(`${m.title} ${m.artist}`.trim());
        const search = await fetch(`https://itunes.apple.com/search?term=${term}&media=music&limit=6`).then((r) => r.json());
        if (cancelled) return;
        const results: { trackName?: string; artistName?: string; previewUrl?: string }[] = search.results ?? [];
        const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
        const hit =
          results.find((r) => r.previewUrl && norm(r.trackName ?? "").includes(norm(m.title).slice(0, 12))) ??
          results.find((r) => r.previewUrl);
        setPreview(hit?.previewUrl ?? null);
      } catch {
        if (!cancelled) setMeta({ title: fallbackTitle ?? "Lagu kenangan", artist: "" });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [spotifyUrl, fallbackTitle]);

  const toggle = () => {
    const a = audioRef.current;
    if (!a || !preview) return;
    if (playing) a.pause();
    else void a.play();
  };

  return (
    <div className="flex items-center gap-3 rounded-xl bg-[#191414] p-3 text-white shadow-lg">
      {meta?.cover ? (
        <img src={meta.cover} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
      ) : (
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-[#1DB954] text-2xl text-black">♪</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{loading ? "Memuat lagu…" : meta?.title}</p>
        <p className="truncate text-xs text-white/60">{meta?.artist || (preview ? "Pratinjau 30 detik" : "Pratinjau tidak tersedia")}</p>
      </div>
      {preview ? (
        <button
          onClick={toggle}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1DB954] text-lg text-black transition hover:scale-105"
          aria-label={playing ? "Jeda" : "Putar pratinjau"}
        >
          {playing ? "⏸" : "▶"}
        </button>
      ) : (
        !loading && (
          <a
            href={spotifyOpenUrl(spotifyUrl) ?? "#"}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-full bg-[#1DB954] px-4 py-2 text-xs font-bold text-black transition hover:brightness-110"
          >
            ▶ Spotify
          </a>
        )
      )}
      {preview && <audio ref={audioRef} src={preview} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />}
    </div>
  );
}
