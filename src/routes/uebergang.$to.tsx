import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { playMusicalCue, type AktPreset } from "@/lib/akt-engine";

export const Route = createFileRoute("/uebergang/$to")({
  component: Transition,
  head: () => ({ meta: [{ title: "Übergang — No Safe Ground" }] }),
});

type Target = {
  route: string;
  num: string;
  title: string;
  subtitle: string;
  epigraph: string;
  preset: AktPreset;
  tint: string;
};

const TARGETS: Record<string, Target> = {
  akt1: { route: "/spielen3d", num: "I", title: "Asche und Papier", subtitle: "Werkstatt · 1938", epigraph: "Bevor die Welt zerbrach, war da noch das Holz, das Licht, der Atem.", preset: "akt1", tint: "rgba(180,120,60,0.18)" },
  akt2: { route: "/spielen3d-akt2", num: "II", title: "Im Verborgenen", subtitle: "Hinterhof · Razzia", epigraph: "Manche Türen schließt man, um zu überleben. Andere, um nicht zu hören.", preset: "akt2", tint: "rgba(60,80,110,0.18)" },
  akt3: { route: "/spielen3d-akt3", num: "III", title: "Nach der Asche", subtitle: "Archiv · Befreiung", epigraph: "Was übrig blieb, war nicht weniger wahr. Nur leiser.", preset: "akt3", tint: "rgba(120,110,100,0.16)" },
  akt4: { route: "/spielen3d-akt4", num: "IV", title: "Erinnerung und Zeugnis", subtitle: "Gedenkstätte", epigraph: "Ein Stein ist kein Mensch. Aber er hält den Namen.", preset: "akt4", tint: "rgba(150,140,110,0.16)" },
  akt5: { route: "/spielen3d-akt5", num: "V", title: "Das Vermächtnis", subtitle: "Generationen", epigraph: "Was du trägst, war einmal jemand anderem schwer.", preset: "akt5", tint: "rgba(200,170,120,0.20)" },
  finale: { route: "/epilog", num: "✦", title: "Die Reise endet — und beginnt", subtitle: "Epilog", epigraph: "Du hast getragen. Jetzt legst du ab.", preset: "akt5", tint: "rgba(220,200,160,0.22)" },
};

const DURATION = 6500; // total interstitial time in ms

function Transition() {
  const { to } = Route.useParams();
  const navigate = useNavigate();
  const target = TARGETS[to] ?? TARGETS.akt1;
  const [phase, setPhase] = useState<"in" | "hold" | "out">("in");

  useEffect(() => {
    // Cinematic audio cue: solo instrument fades into silence
    let ctx: AudioContext | null = null;
    try {
      const Ctor = (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
      ctx = new Ctor();
      playMusicalCue(ctx, target.preset);
    } catch {
      /* audio optional */
    }
    const t1 = window.setTimeout(() => setPhase("hold"), 1400);
    const t2 = window.setTimeout(() => setPhase("out"), DURATION - 1200);
    const t3 = window.setTimeout(() => {
      navigate({ to: target.route });
    }, DURATION);
    return () => {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
      try { ctx?.close(); } catch { /* ignore */ }
    };
  }, [target, navigate]);

  const skip = () => navigate({ to: target.route });

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-black text-amber-50 cursor-pointer select-none"
      onClick={skip}
      style={{ background: `radial-gradient(ellipse at center, ${target.tint} 0%, #000 70%)` }}
    >
      {/* Slow drifting light wash */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 55%, ${target.tint} 0%, transparent 60%)`,
          opacity: phase === "out" ? 0 : 1,
          transition: "opacity 1.2s ease",
          filter: "blur(40px)",
          animation: "uebergangDrift 8s ease-in-out infinite alternate",
        }}
      />
      {/* Film grain overlay */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-[0.08]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.5'/></svg>\")",
        }}
      />

      <div
        className="relative h-full w-full flex flex-col items-center justify-center px-8 text-center"
        style={{
          opacity: phase === "in" ? 0 : phase === "hold" ? 1 : 0,
          transform: phase === "in" ? "translateY(12px)" : "translateY(0)",
          transition: "opacity 1.4s ease, transform 1.6s ease",
        }}
      >
        <div className="text-[10px] uppercase tracking-[0.55em] text-amber-100/50 mb-6">
          Akt {target.num}
        </div>
        <h1 className="font-serif text-4xl md:text-6xl leading-tight text-amber-50/95 mb-4 text-balance">
          {target.title}
        </h1>
        <div className="text-[11px] uppercase tracking-[0.4em] text-amber-100/60 mb-10">
          {target.subtitle}
        </div>
        <p className="font-serif italic text-lg md:text-xl text-amber-100/70 max-w-xl text-balance">
          „{target.epigraph}"
        </p>
      </div>

      <div
        className="absolute bottom-8 left-0 right-0 text-center text-[10px] uppercase tracking-[0.35em] text-amber-100/40"
        style={{ opacity: phase === "hold" ? 1 : 0, transition: "opacity 1s ease" }}
      >
        Klick zum Überspringen
      </div>

      <style>{`
        @keyframes uebergangDrift {
          0%   { transform: translate(-2%, -1%) scale(1.05); }
          100% { transform: translate(2%, 2%) scale(1.15); }
        }
      `}</style>
    </div>
  );
}