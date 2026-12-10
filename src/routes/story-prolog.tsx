import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { loadCrossActState, type CrossActState } from "@/lib/akt-engine";

export const Route = createFileRoute("/story-prolog")({
  component: StoryHub,
  head: () => ({
    meta: [
      { title: "Die Reise — No Safe Ground" },
      { name: "description", content: "Fünf Akte. Eine Stimme. Spiele die gesamte Geschichte als zusammenhängenden Prototyp." },
    ],
  }),
});

const AKTE = [
  { key: "akt1" as const, num: "I", title: "Asche und Papier", subtitle: "Werkstatt · 1938", route: "/uebergang/akt1", tint: "from-amber-900/40 to-stone-900/60" },
  { key: "akt2" as const, num: "II", title: "Im Verborgenen", subtitle: "Hinterhof · Razzia", route: "/uebergang/akt2", tint: "from-slate-900/60 to-zinc-900/70" },
  { key: "akt3" as const, num: "III", title: "Nach der Asche", subtitle: "Archiv · Befreiung", route: "/uebergang/akt3", tint: "from-stone-900/60 to-neutral-900/70" },
  { key: "akt4" as const, num: "IV", title: "Erinnerung und Zeugnis", subtitle: "Gedenkstätte", route: "/uebergang/akt4", tint: "from-zinc-900/50 to-stone-900/60" },
  { key: "akt5" as const, num: "V", title: "Das Vermächtnis", subtitle: "Generationen", route: "/uebergang/akt5", tint: "from-amber-800/30 to-stone-900/60" },
];

function StoryHub() {
  const [state, setState] = useState<CrossActState>({});
  useEffect(() => { setState(loadCrossActState()); }, []);

  const completed = AKTE.filter(a => state[a.key]).length;
  const nextAkt = AKTE.find(a => !state[a.key]) ?? AKTE[0];
  const allDone = completed === AKTE.length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-6 py-16 md:py-24 space-y-12">
        <header className="space-y-4 text-center">
          <div className="text-[10px] uppercase tracking-[0.45em] text-muted-foreground">
            No Safe Ground · Prototyp
          </div>
          <h1 className="font-serif text-4xl md:text-5xl leading-tight text-balance">
            Fünf Akte. Eine Stimme. Eine Reise durch das Danach.
          </h1>
          <p className="font-serif text-lg italic text-muted-foreground max-w-2xl mx-auto text-balance">
            Du gehst durch Werkstätten, verborgene Höfe, ausgebrannte Archive
            und stille Gedenkorte. Jede Entscheidung trägst du in den nächsten Akt.
          </p>
        </header>

        <div className="flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.35em] text-muted-foreground">
          <span>Fortschritt</span>
          <span className="text-foreground">{completed} / {AKTE.length}</span>
        </div>

        <div className="flex justify-center">
          <Link
            to={completed === 0 ? "/intro" : allDone ? "/epilog" : nextAkt.route}
            className="px-10 py-4 bg-amber-100/10 border border-amber-200/40 hover:bg-amber-100/20 transition text-sm tracking-[0.3em] uppercase text-amber-50"
          >
            {completed === 0 ? "Intro & Reise beginnen" : allDone ? "Zum Epilog" : `Weiter mit Akt ${nextAkt.num}`}
          </Link>
        </div>

        <div className="grid gap-3 md:gap-4">
          {AKTE.map((a, i) => {
            const done = !!state[a.key];
            const prevDone = i === 0 || !!state[AKTE[i - 1].key];
            const locked = !done && !prevDone;
            const cardClass = `group block border transition px-6 py-5 bg-gradient-to-r ${a.tint} ${
              locked
                ? "border-foreground/10 opacity-40 pointer-events-none cursor-not-allowed"
                : "border-foreground/20 hover:border-amber-200/50"
            }`;
            const inner = (
              <div className="flex items-center gap-5">
                <div className="font-serif text-3xl text-amber-100/70 w-10 text-center">{a.num}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-serif text-lg leading-tight">{a.title}</div>
                  <div className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground mt-1">
                    {a.subtitle}
                  </div>
                </div>
                <div className="text-[10px] uppercase tracking-[0.3em] shrink-0">
                  {done ? <span className="text-amber-200/80">✓ erlebt</span> : locked ? <span className="text-muted-foreground">verschlossen</span> : <span className="text-foreground/70 group-hover:text-amber-100">eintreten →</span>}
                </div>
              </div>
            );
            if (locked) {
              return <div key={a.key} className={cardClass}>{inner}</div>;
            }
            return (
              <Link key={a.key} to={a.route} className={cardClass}>
                {inner}
              </Link>
            );
          })}
        </div>

        {allDone && (
          <div className="border-t border-foreground/10 pt-10 space-y-4 text-center">
            <div className="text-[10px] uppercase tracking-[0.45em] text-amber-200/70">
              Epilog
            </div>
            <p className="font-serif text-xl italic text-balance max-w-2xl mx-auto">
              Du hast alle fünf Akte durchschritten. Was du getragen hast,
              bleibt — in der Werkstatt, im Hof, im Archiv, am Stein, im
              Echo der nächsten Generation.
            </p>
            <button
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.localStorage.removeItem("nsg.gamestate.v1");
                  window.location.reload();
                }
              }}
              className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground transition pt-4"
            >
              Reise zurücksetzen
            </button>
          </div>
        )}

        <div className="text-center pt-6">
          <Link to="/" className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground">
            ← Zurück zum Game Design Dokument
          </Link>
        </div>
      </div>
    </div>
  );
}