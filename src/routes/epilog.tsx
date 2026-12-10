import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadCrossActState } from "@/lib/akt-engine";
import { MEMORY_CATALOG, loadCollected, CATEGORY_LABEL, type MemoryObject } from "@/lib/memory-archive";

export const Route = createFileRoute("/epilog")({
  component: Epilog,
  head: () => ({
    meta: [
      { title: "Epilog — No Safe Ground" },
      { name: "description", content: "Konsequenzen deiner Entscheidungen und historischer Nachhall." },
    ],
  }),
});

type CreditBlock = { eyebrow: string; title: string; body: string };

const CREDITS: CreditBlock[] = [
  { eyebrow: "1933–1945", title: "Verfolgung und Ausgrenzung",
    body: "Ab 1933 wurden in Deutschland Menschen jüdischer Herkunft, politische Gegner:innen, Sinti und Roma, Menschen mit Behinderungen, Homosexuelle, Zeug:innen Jehovas und viele andere systematisch entrechtet. Berufsverbote, ‚Arisierungen‘, Ghettos und Enteignungen wurden zum Alltag." },
  { eyebrow: "1941–1945", title: "Deportationen",
    body: "Mehr als sechs Millionen jüdische Menschen und Hunderttausende weitere Verfolgte wurden in Vernichtungs- und Konzentrationslager deportiert. Die Deportationszüge fuhren aus fast jedem größeren Bahnhof Europas ab, oft im Blick der Öffentlichkeit." },
  { eyebrow: "1939–1945", title: "Verstecken und Überleben",
    body: "Manche Menschen überlebten, weil Nachbar:innen, Ordensschwestern, Bauernfamilien oder Widerstandsnetzwerke sie versteckten, mit Papieren versorgten oder über Grenzen brachten. Jede Rettung war ein persönliches, oft lebensgefährliches Risiko." },
  { eyebrow: "Zivilcourage", title: "Hilfe im Kleinen",
    body: "Ein Brot am Zaun, eine falsche Aussage vor der Gestapo, ein leerer Dachboden: viele Rettungen bestanden nicht aus großen Gesten, sondern aus kleinen, wiederholten Entscheidungen. Die Namen vieler Helfer:innen sind nie in Ehrenlisten aufgetaucht." },
  { eyebrow: "Widerstand", title: "Aufstand und Netzwerke",
    body: "Vom Warschauer Ghettoaufstand 1943 bis zu Partisan:innen in den Wäldern, von Fluchthelfer:innen bis zu Fälscherwerkstätten: Widerstand nahm viele Formen an. Er scheiterte oft. Er geschah trotzdem." },
  { eyebrow: "Zufall", title: "Überleben durch Umstände",
    body: "Viele Überlebende sagen: ‚Ich habe nicht überlebt, weil ich klüger oder stärker war. Ich habe überlebt, weil an einem bestimmten Tag ein bestimmter Mensch die Tür geöffnet — oder geschlossen — hat.‘" },
  { eyebrow: "1945–1955", title: "DP-Camps und Wiederaufbau",
    body: "Nach 1945 lebten Hunderttausende Überlebende in Displaced-Persons-Camps. Viele fanden keine Angehörigen mehr, keine Wohnung, keine Heimat. Manche emigrierten in die USA, nach Israel oder Südamerika. Andere blieben in Europa und begannen dort noch einmal von vorn." },
  { eyebrow: "Trauma", title: "Was bleibt",
    body: "Traumatische Erfahrungen wirken über Generationen weiter. Schlaflosigkeit, Schweigen, Schuldgefühle bei denen, die überlebt haben: die medizinische und psychologische Aufarbeitung begann spät und ist bis heute nicht abgeschlossen." },
  { eyebrow: "Entschädigung", title: "Ein unfertiger Vorgang",
    body: "Ab 1953 zahlte die Bundesrepublik Entschädigungen — für viele zu spät, für viele nie. Zwangsarbeiter:innen erhielten erst ab 2000 Zahlungen aus einem eigenen Fonds. Rückgabe geraubten Eigentums ist bis heute nicht abgeschlossen." },
  { eyebrow: "Erinnerung", title: "Erinnerungskultur heute",
    body: "Gedenkstätten, Stolpersteine, Zeitzeug:innen-Archive, Schulprojekte, digitale Zeugnisse: Erinnerung ist keine passive Handlung. Sie muss gepflegt, hinterfragt und weitergegeben werden — von jeder Generation neu." },
];

function Epilog() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"epilog" | "credits" | "coda">("epilog");
  const [scroll, setScroll] = useState(0);
  const audioRef = useRef<{ stop: () => void } | null>(null);

  const cross = typeof window !== "undefined" ? loadCrossActState() : {};
  const collected = typeof window !== "undefined" ? loadCollected() : new Set<string>();

  const collectedList = useMemo(
    () => MEMORY_CATALOG.filter((m) => collected.has(m.id)),
    [collected],
  );
  const missingList = useMemo(
    () => MEMORY_CATALOG.filter((m) => !collected.has(m.id)),
    [collected],
  );

  // Somber music
  useEffect(() => {
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      master.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 3);

      const pad = (freq: number) => {
        const o = ctx.createOscillator();
        o.type = "sine"; o.frequency.value = freq;
        const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 780;
        const g = ctx.createGain(); g.gain.value = 0.16;
        o.connect(f).connect(g).connect(master);
        o.start();
        return () => { try { o.stop(); } catch { /* */ } };
      };
      const stops = [pad(110), pad(164.81), pad(220)]; // A2, E3, A3
      audioRef.current = {
        stop: () => {
          try { master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2); } catch { /* */ }
          stops.forEach((s) => s());
          window.setTimeout(() => { try { ctx.close(); } catch { /* */ } }, 1500);
        },
      };
    } catch { /* */ }
    return () => audioRef.current?.stop();
  }, []);

  // Auto-advance epilogue -> credits
  useEffect(() => {
    if (phase !== "epilog") return;
    const t = window.setTimeout(() => setPhase("credits"), 22000);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Auto-scroll credits
  useEffect(() => {
    if (phase !== "credits") return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setScroll((s) => s + dt * 22); // ~22 px/s
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    // credits total ~150s of scroll before coda
    const to = window.setTimeout(() => setPhase("coda"), 160000);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(to); };
  }, [phase]);

  return (
    <div className="min-h-screen bg-black text-amber-50 relative overflow-hidden">
      {/* subtle warm vignette */}
      <div aria-hidden className="fixed inset-0 pointer-events-none"
           style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(120,90,50,0.15) 0%, transparent 60%), radial-gradient(circle, transparent 30%, rgba(0,0,0,0.85) 95%)" }} />

      {phase === "epilog" && <PersonalEpilog cross={cross} collectedList={collectedList} missingList={missingList} onSkip={() => setPhase("credits")} />}
      {phase === "credits" && <CreditsScroll scroll={scroll} onSkip={() => setPhase("coda")} />}
      {phase === "coda" && <Coda onDone={() => navigate({ to: "/story-prolog" })} />}
    </div>
  );
}

function PersonalEpilog({ cross, collectedList, missingList, onSkip }: {
  cross: Record<string, unknown>;
  collectedList: MemoryObject[];
  missingList: MemoryObject[];
  onSkip: () => void;
}) {
  const decisions = Object.entries(cross).filter(([, v]) => v);
  return (
    <div className="relative z-10 max-w-3xl mx-auto px-6 py-24 animate-fade-in">
      <div className="text-[10px] uppercase tracking-[0.5em] text-amber-100/60 text-center mb-4">Epilog · Was du getragen hast</div>
      <h1 className="font-serif text-4xl md:text-5xl text-balance text-center mb-10">Die Konsequenzen bleiben.</h1>

      <section className="space-y-6 font-serif text-lg leading-relaxed text-amber-50/90">
        <p>Am Ende der fünf Akte trägst du nicht nur, was dir zugestoßen ist. Du trägst auch, was du entschieden hast — und was du hast liegen lassen.</p>
        {decisions.length > 0 && (
          <ul className="space-y-2 border-l border-amber-200/20 pl-5 text-base italic text-amber-100/85">
            {decisions.slice(0, 8).map(([k]) => (
              <li key={k}>Du hast <span className="text-amber-50">{k.replace(/[._-]/g, " ")}</span> erlebt.</li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 border-t border-amber-200/15 pt-8">
        <div className="text-[10px] uppercase tracking-[0.4em] text-amber-100/60 mb-4">Erinnerungsstücke</div>
        <div className="grid grid-cols-2 gap-6 font-serif">
          <div>
            <div className="text-sm uppercase tracking-[0.25em] text-amber-200/80 mb-2">Bewahrt</div>
            {collectedList.length === 0 ? (
              <p className="italic text-amber-100/60 text-sm">Keine.</p>
            ) : (
              <ul className="space-y-1 text-sm text-amber-100/85">
                {collectedList.map((m) => <li key={m.id}>· {m.title}</li>)}
              </ul>
            )}
          </div>
          <div>
            <div className="text-sm uppercase tracking-[0.25em] text-amber-200/50 mb-2">Verloren</div>
            {missingList.length === 0 ? (
              <p className="italic text-amber-100/60 text-sm">Nichts blieb ungehoben.</p>
            ) : (
              <ul className="space-y-1 text-sm text-amber-100/50">
                {missingList.slice(0, 8).map((m) => <li key={m.id}>· {m.title}</li>)}
                {missingList.length > 8 && <li className="opacity-60">und {missingList.length - 8} weitere …</li>}
              </ul>
            )}
          </div>
        </div>
      </section>

      <div className="mt-16 text-center">
        <button onClick={onSkip} className="text-[10px] uppercase tracking-[0.35em] text-amber-100/60 hover:text-amber-50">
          Weiter zu den historischen Nachworten →
        </button>
      </div>
    </div>
  );
}

function CreditsScroll({ scroll, onSkip }: { scroll: number; onSkip: () => void }) {
  return (
    <div className="relative z-10 min-h-screen">
      <div
        className="absolute inset-x-0 top-0 flex flex-col items-center px-6"
        style={{ transform: `translateY(calc(100vh - ${scroll}px))` }}
      >
        <div className="max-w-2xl w-full space-y-16 py-24 font-serif text-amber-50/90">
          <header className="text-center space-y-3">
            <div className="text-[10px] uppercase tracking-[0.5em] text-amber-100/60">Historische Nachworte</div>
            <h2 className="text-3xl md:text-4xl text-balance">Was jenseits dieser Geschichte geschah</h2>
          </header>
          {CREDITS.map((c) => (
            <article key={c.title} className="space-y-3">
              <div className="text-[10px] uppercase tracking-[0.4em] text-amber-200/70">{c.eyebrow}</div>
              <h3 className="text-2xl">{c.title}</h3>
              <p className="text-base leading-relaxed italic text-amber-100/85">{c.body}</p>
            </article>
          ))}
          <div className="pt-12 text-center space-y-6 text-lg leading-relaxed text-amber-50">
            <p>„Die Erinnerung an die unter dem Nationalsozialismus Verfolgten bleibt eine gemeinsame Verantwortung."</p>
            <p className="italic text-amber-100/85">„Geschichte endet nicht mit den Ereignissen selbst. Sie geht weiter — durch Erinnerung, durch Familien, durch Gesellschaft."</p>
          </div>
        </div>
      </div>

      <div className="fixed bottom-4 right-6 z-20 flex gap-4">
        <button onClick={onSkip} className="text-[10px] uppercase tracking-[0.35em] text-white/50 hover:text-white/80">
          Abspann überspringen
        </button>
      </div>
    </div>
  );
}

function Coda({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  useEffect(() => {
    const t = window.setTimeout(() => { navigate({ to: "/reflexion" }); }, 12000);
    return () => window.clearTimeout(t);
  }, [navigate]);
  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center text-center px-6 animate-fade-in">
      <div className="text-[10px] uppercase tracking-[0.5em] text-amber-100/60 mb-6">No Safe Ground</div>
      <p className="font-serif italic text-xl md:text-2xl text-amber-50/90 max-w-2xl text-balance leading-relaxed">
        „Was du weiterträgst, bleibt."
      </p>
      <div className="mt-16 flex gap-6">
        <Link to="/reflexion" className="text-[11px] uppercase tracking-[0.35em] text-amber-100/80 hover:text-amber-50">Jetzt zum Reflexionsmodus →</Link>
        <Link to="/erinnerungen" className="text-[11px] uppercase tracking-[0.35em] text-amber-100/60 hover:text-amber-50">Erinnerungsarchiv</Link>
        <button onClick={onDone} className="text-[11px] uppercase tracking-[0.35em] text-amber-100/40 hover:text-amber-50">Verweilen</button>
      </div>
    </div>
  );
}
