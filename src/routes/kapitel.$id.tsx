import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CHAPTERS, loadFlags, recordDecision, markCompleted, type Beat, type Choice, type Chapter } from "@/lib/chapters";
import { collectMemory } from "@/lib/memory-archive";
import { triggerCutscene, CHAPTER_CINEMATICS } from "@/lib/cutscene";

export const Route = createFileRoute("/kapitel/$id")({
  component: ChapterPlayer,
  head: ({ params }) => {
    const ch = CHAPTERS.find((c) => c.id === params.id);
    return {
      meta: [
        { title: ch ? `${ch.title} — Kapitel ${ch.number}` : "Kapitel" },
        { name: "description", content: ch?.theme ?? "Kapitel der Reise." },
        { name: "robots", content: "noindex" },
      ],
    };
  },
});

function ChapterPlayer() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const chapter = CHAPTERS.find((c) => c.id === id);
  const [step, setStep] = useState(0);
  const [flags, setFlags] = useState(loadFlags());
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [reflectionText, setReflectionText] = useState<string | null>(null);
  const [showContext, setShowContext] = useState(false);

  useEffect(() => { setStep(0); setFlags(loadFlags()); setChosen({}); setReflectionText(null); }, [id]);

  // Fire the chapter opening cinematic once per session.
  useEffect(() => {
    if (!chapter) return;
    const key = `nsg.cutscene.seen.chapter.${chapter.number}.open`;
    try {
      if (!window.sessionStorage.getItem(key) && CHAPTER_CINEMATICS[`chapter.${chapter.number}.open`]) {
        window.sessionStorage.setItem(key, "1");
        window.setTimeout(() => triggerCutscene(`chapter.${chapter.number}.open`), 300);
      }
    } catch { /* ignore */ }
  }, [chapter]);

  if (!chapter) {
    return (
      <div className="min-h-screen bg-[#12100c] text-amber-50 flex items-center justify-center">
        <div>Unbekanntes Kapitel. <Link to="/kapitel" className="underline">Zurück</Link></div>
      </div>
    );
  }

  const beat: Beat | undefined = chapter.beats[step];
  const isLast = step >= chapter.beats.length;

  useEffect(() => {
    if (beat?.kind === "memory" && beat.memoryId) {
      // collect quietly (Memory toast will fire)
      const t = window.setTimeout(() => collectMemory(beat.memoryId!), 400);
      return () => window.clearTimeout(t);
    }
  }, [beat]);

  useEffect(() => {
    if (isLast) markCompleted(chapter.id);
  }, [isLast, chapter.id]);

  // Fire the chapter closing cinematic when the player reaches the end.
  useEffect(() => {
    if (!isLast) return;
    const key = `nsg.cutscene.seen.chapter.${chapter.number}.close`;
    try {
      if (!window.sessionStorage.getItem(key) && CHAPTER_CINEMATICS[`chapter.${chapter.number}.close`]) {
        window.sessionStorage.setItem(key, "1");
        window.setTimeout(() => triggerCutscene(`chapter.${chapter.number}.close`), 500);
      }
    } catch { /* ignore */ }
  }, [isLast, chapter.number]);

  const next = () => {
    setReflectionText(null);
    setStep((s) => s + 1);
  };

  const choose = (c: Choice) => {
    recordDecision(chapter, c);
    setFlags(loadFlags());
    setChosen((prev) => ({ ...prev, [beat!.id]: c.id }));
    setReflectionText(c.reflection);
  };

  const nextChapter = CHAPTERS[chapter.number] ?? null; // number is 1-indexed; array is 0-indexed => next by index = number

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0e0c08] via-[#12100c] to-[#0a0906] text-amber-50">
      <div className="max-w-2xl mx-auto px-6 py-14">
        <header className="mb-10">
          <Link to="/kapitel" className="text-[10px] uppercase tracking-[0.35em] text-amber-100/50 hover:text-amber-100">← Kapitelübersicht</Link>
          <div className="text-[10px] uppercase tracking-[0.5em] text-amber-200/60 mt-6">Kapitel {chapter.number} · {chapter.year}</div>
          <h1 className="font-serif text-3xl md:text-4xl mt-1">{chapter.title}</h1>
          <div className="text-[11px] uppercase tracking-[0.3em] text-amber-100/50 mt-1">{chapter.place}</div>
        </header>

        <div className="mb-4 h-[3px] bg-amber-100/10 relative overflow-hidden">
          <div className="absolute inset-y-0 left-0 bg-amber-200/60 transition-all"
            style={{ width: `${Math.min(100, (step / chapter.beats.length) * 100)}%` }} />
        </div>

        {!isLast && beat && (
          <BeatView beat={beat} chosen={chosen[beat.id]} reflectionText={reflectionText}
            flags={flags} onChoose={choose} onNext={next} />
        )}

        {isLast && (
          <div className="animate-fade-in space-y-6">
            <div className="text-[10px] uppercase tracking-[0.4em] text-amber-200/70">Kapitelende</div>
            <p className="font-serif italic text-xl leading-relaxed text-amber-50/90">
              „Was du hier gelesen hast, geht mit dir weiter — in das nächste Kapitel oder in die Stille dazwischen."
            </p>
            <div className="p-4 border border-amber-100/15 bg-amber-50/[0.03]">
              <button onClick={() => setShowContext((v) => !v)}
                className="text-[10px] uppercase tracking-[0.3em] text-amber-200/80 hover:text-amber-100">
                {showContext ? "Historischen Kontext schließen" : "Historischer Kontext ▾"}
              </button>
              {showContext && (
                <p className="mt-3 text-sm leading-relaxed text-amber-100/85">{chapter.historicalContext}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-4 pt-4">
              {nextChapter && (
                <Link to="/kapitel/$id" params={{ id: nextChapter.id }}
                  className="px-4 py-2 border border-amber-200/50 text-amber-100 hover:bg-amber-100/10 text-[11px] uppercase tracking-[0.3em]">
                  Kapitel {nextChapter.number}: {nextChapter.title} →
                </Link>
              )}
              {!nextChapter && (
                <button onClick={() => navigate({ to: "/reflexion" })}
                  className="px-4 py-2 border border-amber-200/60 text-amber-50 bg-amber-100/10 hover:bg-amber-100/20 text-[11px] uppercase tracking-[0.3em]">
                  Reflexionsmodus öffnen →
                </button>
              )}
              <Link to="/kapitel" className="px-4 py-2 text-[11px] uppercase tracking-[0.3em] text-amber-100/60 hover:text-amber-100">
                Zur Übersicht
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function BeatView({
  beat, chosen, reflectionText, flags, onChoose, onNext,
}: {
  beat: Beat; chosen?: string; reflectionText: string | null;
  flags: ReturnType<typeof loadFlags>;
  onChoose: (c: Choice) => void; onNext: () => void;
}) {
  const availableChoices = useMemo(
    () => (beat.choices ?? []).filter((c) => !c.requires || c.requires(flags)),
    [beat, flags],
  );

  return (
    <article className="space-y-6 animate-fade-in">
      {beat.kind === "narration" && (
        <p className="font-serif text-lg md:text-xl leading-relaxed text-amber-50/95">{beat.text}</p>
      )}
      {beat.kind === "dialogue" && (
        <div>
          {beat.speaker && (
            <div className="text-[10px] uppercase tracking-[0.35em] text-amber-200/70 mb-2">{beat.speaker}</div>
          )}
          <p className="font-serif italic text-lg leading-relaxed text-amber-50/95 border-l-2 border-amber-300/40 pl-4">{beat.text}</p>
        </div>
      )}
      {beat.kind === "environment" && (
        <div className="p-4 border border-amber-100/15 bg-amber-50/[0.04]">
          {beat.envDetail && (
            <div className="text-[10px] uppercase tracking-[0.35em] text-amber-200/70 mb-2">{beat.envDetail}</div>
          )}
          <p className="font-serif text-base leading-relaxed text-amber-50/90">{beat.text}</p>
        </div>
      )}
      {beat.kind === "memory" && (
        <div className="p-4 border border-amber-200/30 bg-gradient-to-br from-amber-950/40 to-stone-950/40">
          <div className="text-[10px] uppercase tracking-[0.35em] text-amber-200/80 mb-2">Erinnerungsstück</div>
          <p className="font-serif italic text-base leading-relaxed text-amber-50/90">{beat.text}</p>
          <div className="mt-2 text-[10px] uppercase tracking-[0.3em] text-amber-100/60">
            Ins Archiv aufgenommen.
          </div>
        </div>
      )}
      {beat.kind === "decision" && (
        <div className="space-y-4">
          <p className="font-serif text-lg leading-relaxed text-amber-50/95">{beat.text}</p>
          <div className="space-y-2">
            {availableChoices.map((c) => {
              const isChosen = chosen === c.id;
              const disabled = !!chosen && !isChosen;
              return (
                <button key={c.id} disabled={!!chosen}
                  onClick={() => onChoose(c)}
                  className={`w-full text-left p-4 border transition ${
                    isChosen ? "border-amber-200/70 bg-amber-100/10" :
                    disabled ? "border-amber-100/10 opacity-40 cursor-not-allowed" :
                    "border-amber-100/25 bg-amber-50/[0.03] hover:border-amber-200/60 hover:bg-amber-50/[0.06]"
                  }`}>
                  <div className="font-serif text-base">{c.label}</div>
                  {c.echoesIn && !chosen && (
                    <div className="text-[9px] uppercase tracking-[0.3em] text-amber-100/40 mt-1">Kann später nachwirken</div>
                  )}
                </button>
              );
            })}
          </div>
          {reflectionText && (
            <div className="p-4 border-l-2 border-amber-300/60 bg-amber-50/[0.04] animate-fade-in">
              <div className="text-[10px] uppercase tracking-[0.3em] text-amber-200/70 mb-2">Was danach blieb</div>
              <p className="font-serif italic text-base text-amber-50/90 leading-relaxed">{reflectionText}</p>
            </div>
          )}
        </div>
      )}

      <div className="pt-4">
        {beat.kind === "decision" ? (
          chosen && (
            <button onClick={onNext} className="text-[11px] uppercase tracking-[0.35em] text-amber-100/80 hover:text-amber-50">
              Weiter →
            </button>
          )
        ) : (
          <button onClick={onNext} className="text-[11px] uppercase tracking-[0.35em] text-amber-100/80 hover:text-amber-50">
            Weiter →
          </button>
        )}
      </div>
    </article>
  );
}

// Silence unused-import complaints in strict mode
export type _ChapterAlias = Chapter;
