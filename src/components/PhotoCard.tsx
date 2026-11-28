import type { Memory } from "../data";
import { categoryEmoji, formatDate } from "../data";

interface Props {
  memory: Memory;
  index: number;
  favorite: boolean;
  /** Hanya admin yang boleh mengubah favorit & menghapus */
  isAdmin: boolean;
  onOpen: () => void;
  onToggleFav: () => void;
  /** Dipanggil saat tamu menekan tombol terkunci */
  onLocked: () => void;
  onDelete?: () => void;
}

const ROTATIONS = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "rotate-0"];

export default function PhotoCard({ memory, index, favorite, isAdmin, onOpen, onToggleFav, onLocked, onDelete }: Props) {
  const rot = ROTATIONS[index % ROTATIONS.length];
  return (
    <div
      className="mb-8 break-inside-avoid fade-up"
      style={{ animationDelay: `${Math.min(index, 12) * 50}ms` }}
    >
      <figure
        className={`group relative cursor-pointer bg-paper p-3 pb-4 shadow-[0_6px_20px_rgba(59,47,42,0.12)] transition-all duration-300 hover:z-10 hover:rotate-0 hover:scale-[1.03] hover:shadow-[0_14px_40px_rgba(59,47,42,0.22)] ${rot}`}
        onClick={onOpen}
      >
        {index % 3 === 0 && <span className="tape" />}
        <div className="relative overflow-hidden bg-stone-200">
          <img
            src={memory.src}
            alt={memory.title}
            loading="lazy"
            className="w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <span className="absolute left-2 top-2 rounded-full bg-white/85 px-2.5 py-1 text-xs font-medium text-ink backdrop-blur">
            {categoryEmoji(memory.category)} {memory.category}
          </span>
          {memory.spotifyUrl && (
            <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-[#191414]/85 py-1 pl-1 pr-2.5 text-xs font-semibold text-white backdrop-blur">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[#1DB954] text-[10px] text-black">♪</span>
              Ada lagu
            </span>
          )}
          {memory.featured && (
            <span className="absolute bottom-2 right-2 rounded-full bg-amber-400 px-2 py-1 text-xs shadow">⭐</span>
          )}
          <div className="absolute right-2 top-2 flex gap-1.5">
            {isAdmin && onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm("Hapus kenangan ini?")) onDelete();
                }}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/85 text-sm opacity-0 backdrop-blur transition group-hover:opacity-100 hover:bg-white"
                aria-label="Hapus"
                title="Hapus (admin)"
              >
                🗑️
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (isAdmin) onToggleFav();
                else onLocked();
              }}
              className={`grid h-8 w-8 place-items-center rounded-full backdrop-blur transition hover:scale-110 ${
                favorite ? "bg-rose text-white" : "bg-white/85 text-ink"
              }`}
              aria-label="Favorit"
              title={isAdmin ? "Favorit" : "Favorit — khusus admin 🔒"}
            >
              {favorite ? "♥" : isAdmin ? "♡" : "🔒"}
            </button>
          </div>
        </div>
        <figcaption className="px-1 pt-3 text-center">
          <p className="font-hand text-2xl leading-tight text-ink">{memory.title}</p>
          <p className="mt-1 text-xs uppercase tracking-widest text-stone-500">
            {formatDate(memory.date)}
            {memory.location ? ` · ${memory.location}` : ""}
          </p>
        </figcaption>
      </figure>
    </div>
  );
}
