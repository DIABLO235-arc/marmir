import type { Memory } from "../data";
import { formatDate, onThisDay } from "../data";

/** Panel "Kenangan Hari Ini": foto yang diambil pada tanggal yang sama tahun lalu. */
export default function OnThisDay({ memories, onOpen }: { memories: Memory[]; onOpen: (id: string) => void }) {
  const items = onThisDay(memories);
  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
      <div className="rounded-3xl bg-paper p-6 shadow-sm ring-1 ring-line/70 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-hand text-3xl text-rose">hari ini, dulu sekali… 🕰️</p>
            <h2 className="font-serif text-3xl font-extrabold">Kenangan Hari Ini</h2>
          </div>
          <p className="text-sm text-stone-500">{items.length} momen dari tahun lalu</p>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((m) => (
            <button key={m.id} onClick={() => onOpen(m.id)} className="group overflow-hidden rounded-xl text-left ring-1 ring-line/60 transition hover:-translate-y-1 hover:shadow-lg">
              <img src={m.src} alt={m.title} className="h-40 w-full object-cover transition group-hover:scale-105" />
              <span className="block bg-surface-2/60 p-3">
                <span className="block truncate font-hand text-2xl leading-tight">{m.title}</span>
                <span className="block text-xs uppercase tracking-widest text-stone-500">{formatDate(m.date)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
