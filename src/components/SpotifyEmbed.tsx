import { parseSpotify, spotifyEmbedUrl, spotifyLabel, spotifyOpenUrl } from "../utils/spotify";

interface Props {
  url?: string;
  compact?: boolean;
  showOpenLink?: boolean;
  className?: string;
  title?: string;
}

export default function SpotifyEmbed({ url, compact = false, showOpenLink = true, className = "", title }: Props) {
  const embed = spotifyEmbedUrl(url);
  const ref = parseSpotify(url);
  if (!embed || !ref) return null;

  const tall = ref.kind === "playlist" || ref.kind === "album" || ref.kind === "show";
  const height = compact ? 152 : tall ? 352 : 152;

  return (
    <div className={`w-full ${className}`}>
      <div className="overflow-hidden rounded-xl bg-[#191414] shadow-lg">
        <iframe
          title={title ?? `Spotify ${spotifyLabel(url)}`}
          src={embed}
          width="100%"
          height={height}
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="block"
        />
      </div>
      {showOpenLink && (
        <a
          href={spotifyOpenUrl(url) ?? "#"}
          target="_blank"
          rel="noreferrer"
          className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#1DB954] hover:underline"
        >
          <span className="grid h-4 w-4 place-items-center rounded-full bg-[#1DB954] text-[9px] text-black">♪</span>
          Buka di Spotify ↗
        </a>
      )}
    </div>
  );
}
