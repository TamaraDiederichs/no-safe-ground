import { createFileRoute, Link } from "@tanstack/react-router";
import { CHAPTERS, CHARACTERS, loadProgress, loadDecisions, resetChapterState } from "@/lib/chapters";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/kapitel/")({
  component: Hub,
  head: () => ({
    meta: [
      { title: "Kapitel — No Safe Ground" },
      { name: "description", content: "Acht Kapitel: vom gewöhnlichen Sommer 1938 bis zum Weitertragen der Erinnerung." },
    ],
  }),
});

function Hub() {
  const [progress, setProgress] = useState<{ completed: string[] }>({ completed: [] });
  const [decisionCount, setDecisionCount] = useState(0);
  useEffect(() => { setProgress(loadProgress()); setDecisionCount(loadDecisions().length); }, []);
  const done = new Set(progress.completed);
  const total = CHAPTERS.length;

  return (
    <div className="min-h-screen bg-[#12100c] text-amber-50">
      <div className="max-w-5xl mx-auto px-6 py-14">
        <header className="mb-12">
          <div className="text-[10px] uppercase tracking-[0.5em] text-amber-100/60">Kapitel-Reise</div>
          <h1 className="font-serif text-4xl md:text-5xl mt-2">Acht Kapitel, eine Geschichte</h1>
          <p className="mt-4 max-w-2xl text-amber-100/80 italic font-serif leading-relaxed">
            Vom gewöhnlichen Sommer 1938 bis zum Gespräch mit einer Enkelin in Brooklyn. Keine Punkte, keine Zeit, keine Rangliste — nur Entscheidungen und ihre Nachhalle.
          </p>
          <div className="mt-6 flex items-center gap-6 text-[11px] uppercase tracking-[0.3em] text-amber-100/60">
            <span>{done.size} / {total} abgeschlossen</span>
            <span>{decisionCount} Entscheidungen</span>
            <Link to="/reflexion" className="text-amber-200/80 hover:text-amber-100 underline decoration-amber-300/40 underline-offset-4">
              Reflexionsmodus →
            </Link>
            <button
              className="ml-auto text-amber-100/40 hover:text-amber-100/80"
              onClick={() => { if (confirm("Alle Kapitel-Entscheidungen zurücksetzen?")) { resetChapterState(); setProgress({ completed: [] }); setDecisionCount(0); } }}
            >Zurücksetzen</button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHAPTERS.map((ch) => {
            const isDone = done.has(ch.id);
            return (
              <Link key={ch.id} to="/kapitel/$id" params={{ id: ch.id }}
                className="group block p-5 border border-amber-100/15 bg-amber-50/[0.03] hover:bg-amber-50/[0.06] hover:border-amber-200/40 transition">
                <div className="flex items-baseline justify-between mb-2">
                  <div className="text-[10px] uppercase tracking-[0.4em] text-amber-200/70">Kapitel {ch.number}</div>
                  {isDone && <div className="text-[9px] uppercase tracking-[0.3em] text-emerald-200/70">gelesen</div>}
                </div>
                <h2 className="font-serif text-2xl leading-snug">{ch.title}</h2>
                <div className="text-[11px] uppercase tracking-[0.25em] text-amber-100/50 mt-1">{ch.subtitle}</div>
                <p className="mt-3 text-sm italic text-amber-100/80">{ch.theme}</p>
                <div className="mt-4 text-[10px] uppercase tracking-[0.3em] text-amber-100/40 group-hover:text-amber-200/70">
                  Öffnen →
                </div>
              </Link>
            );
          })}
        </div>

        <section className="mt-16">
          <h2 className="font-serif text-2xl mb-4">Figuren</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {CHARACTERS.map((c) => (
              <div key={c.id} className="p-4 border border-amber-100/10 bg-black/20">
                <div className="text-[10px] uppercase tracking-[0.3em] text-amber-100/50">{c.role}{c.age ? ` · ${c.age}` : ""}</div>
                <div className="font-serif text-lg mt-1">{c.name}</div>
                <p className="mt-2 text-sm text-amber-100/75 leading-relaxed">{c.bio}</p>
                <div className="mt-3 text-[11px] text-amber-100/60">
                  <div><span className="uppercase tracking-[0.2em] text-[9px] text-amber-200/60">Furcht: </span>{c.fears}</div>
                  <div><span className="uppercase tracking-[0.2em] text-[9px] text-amber-200/60">Hoffnung: </span>{c.hopes}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-16 flex gap-6 border-t border-amber-100/10 pt-8 text-[11px] uppercase tracking-[0.3em]">
          <Link to="/story-prolog" className="text-amber-100/70 hover:text-amber-50">← Zur 3D-Reise</Link>
          <Link to="/erinnerungen" className="text-amber-100/70 hover:text-amber-50">Erinnerungsarchiv</Link>
          <Link to="/reflexion" className="text-amber-100/70 hover:text-amber-50">Reflexion →</Link>
        </div>
      </div>
    </div>
  );
}
