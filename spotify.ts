export type SpotifyKind = "track" | "album" | "playlist" | "artist" | "episode" | "show";

export interface SpotifyRef {
  kind: SpotifyKind;
  id: string;
}

const KINDS: SpotifyKind[] = ["track", "album", "playlist", "artist", "episode", "show"];

/**
 * Terima berbagai format dari Spotify:
 * - https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v?si=xxxx
 * - https://open.spotify.com/intl-id/track/xxxx
 * - https://open.spotify.com/embed/track/xxxx
 * - spotify:track:xxxx
 */
export function parseSpotify(input?: string | null): SpotifyRef | null {
  if (!input) return null;
  const s = input.trim();
  if (!s) return null;

  const uri = s.match(/^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]+)/);
  if (uri) return { kind: uri[1] as SpotifyKind, id: uri[2] };

  const url = s.match(
    /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]+)/
  );
  if (url) return { kind: url[1] as SpotifyKind, id: url[2] };

  return null;
}

export function isValidSpotify(input?: string | null) {
  return parseSpotify(input) !== null;
}

export function spotifyEmbedUrl(input?: string | null, theme: "dark" | "light" = "dark") {
  const ref = parseSpotify(input);
  if (!ref) return null;
  return `https://open.spotify.com/embed/${ref.kind}/${ref.id}?utm_source=generator&theme=${theme === "dark" ? "0" : "1"}`;
}

export function spotifyOpenUrl(input?: string | null) {
  const ref = parseSpotify(input);
  if (!ref) return null;
  return `https://open.spotify.com/${ref.kind}/${ref.id}`;
}

export function spotifyLabel(input?: string | null) {
  const ref = parseSpotify(input);
  if (!ref) return "";
  const map: Record<SpotifyKind, string> = {
    track: "Lagu",
    album: "Album",
    playlist: "Playlist",
    artist: "Artis",
    episode: "Episode Podcast",
    show: "Podcast",
  };
  return map[ref.kind];
}

export { KINDS };

export interface SongSuggestion {
  title: string;
  artist: string;
  mood: string;
  url: string;
}

/** Contoh lagu siap klik — admin tetap bisa menempel link lagu apa pun dari Spotify. */
export const SPOTIFY_SUGGESTIONS: SongSuggestion[] = [
  { title: "Perfect", artist: "Ed Sheeran", mood: "Romantis · Keluarga", url: "https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v" },
  { title: "All of Me", artist: "John Legend", mood: "Hangat · Haru", url: "https://open.spotify.com/track/3U4isOIWM3VvDubwSI3y7a" },
  { title: "A Sky Full of Stars", artist: "Coldplay", mood: "Liburan · Senja", url: "https://open.spotify.com/track/0FDzzruyVECATHXKHFs9eJ" },
  { title: "Shape of You", artist: "Ed Sheeran", mood: "Perayaan · Seru", url: "https://open.spotify.com/track/7qiZfU4dY1lWllzX7mPBI3" },
  { title: "Count on Me", artist: "Bruno Mars", mood: "Sahabat", url: "https://open.spotify.com/track/7mICu1HNLkDeYfl72o7aA5" },
  { title: "Photograph", artist: "Ed Sheeran", mood: "Nostalgia · Kenangan", url: "https://open.spotify.com/track/1HNkqx9AhdggJJo7PZjNZn" },
];

export const DEFAULT_THEME_SONG = SPOTIFY_SUGGESTIONS[5].url;
