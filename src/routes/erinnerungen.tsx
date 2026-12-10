import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  MEMORY_CATALOG, loadCollected, CATEGORY_LABEL,
  resetArchive, type MemoryObject, type MemoryCategory,
} from "@/lib/memory-archive";

export const Route = createFileRoute("/erinnerungen")({
  component: Archive,
  head: () => ({
    meta: [
      { title: "Erinnerungen — No Safe Ground" },
      { name: "description", content: "Archiv der gesammelten Erinnerungsstücke: Fotos, Briefe, Tagebuchseiten, Zeichnungen." },
    ],
  }),
});

const CATEGORIES: (MemoryCategory | "all")[] = ["all", "photo", "letter", "diary", "drawing"];
const AKTE = ["akt1", "akt2", "akt3", "akt4", "akt5"] as const;
const AKT_LABEL: Record<(typeof AKTE)[number], string> = {
  akt1: "Akt I", akt2: "Akt II", akt3: "Akt III", akt4: "Akt IV", akt5: "Akt V",
};

function Archive() {
  const [collected, setCollected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<MemoryCategory | "all">("all");
  const [open, setOpen] = useState<MemoryObject | null>(null);

  useEffect(() => {
    setCollected(loadCollected());
    const onCol = () => setCollected(loadCollected());
    window.addEventListener("nsg:memory-collected", onCol);
    return () => window.removeEventListener("nsg:memory-collected", onCol);
  }, []);

  const items = filter === "all" ? MEMORY_CATALOG : MEMORY_CATALOG.filter((m) => m.category === filter);
  const gotCount = MEMORY_CATALOG.filter((m) => collected.has(m.id)).length;

  return (
    <div className="min-h-screen bg-[#1a140d] text-amber-50">
      <div className="max-w-6xl mx-auto px-6 py-14">
        <header className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <div>
            <div className="text-[10px] uppercase tracking-[0.5em] text-amber-100/60">Erinnerungsarchiv</div>
            <h1 className="font-serif text-4xl md:text-5xl mt-2">Was bewahrt wurde</h1>
            <p className="mt-2 text-amber-100/70 italic font-serif">Fotografien, Briefe, Tagebuchseiten und Zeichnungen aus den fünf Akten.</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-serif">{gotCount} <span className="text-amber-100/50 text-lg">/ {MEMORY_CATALOG.length}</span></div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-amber-100/50">Gesammelt</div>
          </div>
        </header>

        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setFilter(c)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.25em] border transition ${
                filter === c ? "border-amber-200/80 bg-amber-100/10 text-amber-50" : "border-amber-100/20 text-amber-100/60 hover:border-amber-200/50"
              }`}>
              {c === "all" ? "Alle" : CATEGORY_LABEL[c]}
            </button>
          ))}
          <button
            onClick={() => { if (confirm("Archiv zurücksetzen? Gesammelte Erinnerungen gehen verloren.")) { resetArchive(); setCollected(new Set()); } }}
            className="ml-auto px-3 py-1.5 text-[10px] uppercase tracking-[0.25em] border border-transparent text-amber-100/40 hover:text-amber-100/80"
          >Zurücksetzen</button>
        </div>

        {AKTE.map((akt) => {
          const grp = items.filter((m) => m.akt === akt);
          if (grp.length === 0) return null;
          return (
            <section key={akt} className="mb-12">
              <div className="text-[10px] uppercase tracking-[0.4em] text-amber-200/60 mb-4">{AKT_LABEL[akt]}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {grp.map((m) => {
                  const has = collected.has(m.id);
                  return (
                    <button key={m.id} onClick={() => has && setOpen(m)}
                      className={`text-left p-4 border transition ${
                        has ? "border-amber-100/25 bg-amber-50/[0.04] hover:border-amber-200/60 hover:bg-amber-50/[0.07]" : "border-amber-100/10 bg-black/30 opacity-50 cursor-not-allowed"
                      }`}>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="text-[10px] uppercase tracking-[0.3em] text-amber-100/50">
                          {CATEGORY_LABEL[m.category]}{m.year ? ` · ${m.year}` : ""}
                        </div>
                        {!has && <span className="text-[10px] uppercase tracking-[0.3em] text-amber-100/30">verborgen</span>}
                      </div>
                      <div className="font-serif text-lg leading-snug">{has ? m.title : "Noch nicht entdeckt"}</div>
                      <div className="mt-2 text-sm italic text-amber-100/70 line-clamp-2">
                        {has ? m.short : "Diese Erinnerung wartet in einem der Akte auf dich."}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        <div className="mt-16 flex gap-6 border-t border-amber-100/10 pt-8">
          <Link to="/story-prolog" className="text-[11px] uppercase tracking-[0.3em] text-amber-100/70 hover:text-amber-50">← Zur Reise</Link>
          <Link to="/epilog" className="text-[11px] uppercase tracking-[0.3em] text-amber-100/70 hover:text-amber-50">Zum Epilog →</Link>
        </div>
      </div>

      {open && <MemoryModal m={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function MemoryModal({ m, onClose }: { m: MemoryObject; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const font = m.category === "letter" || m.category === "diary"
    ? "'Cormorant Garamond', serif"
    : "'Cormorant Garamond', serif";
  return (
    <div className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-6 animate-fade-in" onClick={onClose}>
      <div
        className="relative max-w-2xl w-full p-8 md:p-12 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "linear-gradient(180deg, #f4e7c9 0%, #e8d5a8 100%)",
          color: "#2a1f10",
          fontFamily: font,
          boxShadow: "0 30px 80px rgba(0,0,0,0.7), inset 0 0 90px rgba(120,80,40,0.15)",
          borderRadius: 2,
          transform: "rotate(-0.3deg)",
        }}
      >
        <div aria-hidden className="absolute inset-0 pointer-events-none mix-blend-multiply opacity-60"
          style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.7' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.35'/></svg>\")" }} />
        <div className="relative">
          <div className="text-[10px] uppercase tracking-[0.4em] text-stone-700/70 mb-2">
            {CATEGORY_LABEL[m.category]}{m.year ? ` · ${m.year}` : ""}{m.author ? ` · ${m.author}` : ""}
          </div>
          <h2 className="text-3xl mb-6" style={{ fontWeight: 600 }}>{m.title}</h2>
          <p className="text-lg leading-relaxed italic" style={{ letterSpacing: "0.01em" }}>„{m.body}"</p>
          {m.unlocksHint && (
            <div className="mt-8 border-t border-stone-700/25 pt-4 text-sm text-stone-700 not-italic">
              <span className="uppercase tracking-[0.3em] text-[10px] text-stone-700/60">Freischaltung: </span>
              {m.unlocksHint}
            </div>
          )}
          <button onClick={onClose} className="mt-8 text-[10px] uppercase tracking-[0.3em] text-stone-700/70 hover:text-stone-900">Schließen · ESC</button>
        </div>
      </div>
    </div>
  );
}
