import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import img01 from "@/assets/spielen/01-mantel.jpg";
import img02 from "@/assets/spielen/02-strasse.jpg";
import img03 from "@/assets/spielen/03-schaufenster.jpg";
import img04 from "@/assets/spielen/04-tasche.jpg";
import img05 from "@/assets/spielen/05-schultor.jpg";
import img06 from "@/assets/spielen/06-hinterhof.jpg";
import img07 from "@/assets/spielen/07-treppenhaus.jpg";

export const Route = createFileRoute("/spielen")({
  head: () => ({
    meta: [
      { title: "Prototyp · Auf dem Schulweg — No Safe Ground" },
      {
        name: "description",
        content:
          "Spielbarer Kurzprototyp aus No Safe Ground in Ich-Perspektive: Mira, neun Jahre alt, auf dem Schulweg im Herbst 1941.",
      },
    ],
  }),
  component: PrototypePage,
});

type State = { scham: number; geheimnislast: number; vertrauen: number };
type Choice = { label: string; to: string; deltas?: Partial<State> };
type Line = { speaker?: "ich" | "mama" | "hanna" | "junge" | "umwelt"; text: string };
type Node = {
  id: string;
  ort: string;
  zeit: string;
  bild: string;
  lines: Line[];
  choices?: Choice[];
  end?: { titel: string; nachklang: string };
};

const nodes: Record<string, Node> = {
  start: {
    id: "start",
    ort: "Vor dem Haus, Lindenstraße 14",
    zeit: "Herbst 1941 · 7:42 Uhr",
    bild: img01,
    lines: [
      { speaker: "ich", text: "Mein Mantel riecht nach Kampfer. Mama hat den Stern noch einmal nachgenäht — der Faden war gestern Abend gerissen." },
      { speaker: "mama", text: "Geh nicht durch den Park. Und sprich niemanden an, der dich nicht zuerst grüßt." },
      { speaker: "ich", text: "Ich nicke. Ihre Finger zittern ein wenig. Sie merkt es nicht, oder sie tut so." },
      { speaker: "umwelt", text: "Ich trete auf die Straße. Auf der anderen Seite wartet Hanna. Sie war bis letzten Sommer meine beste Freundin. Heute trägt sie ein neues Band im Haar." },
    ],
    choices: [
      { label: "Hanna zuwinken", to: "winken", deltas: { vertrauen: 1 } },
      { label: "Den Blick senken und weitergehen", to: "senken", deltas: { scham: 2 } },
      { label: "Den Stern mit der Schultasche verdecken", to: "verdecken", deltas: { geheimnislast: 2, scham: 1 } },
    ],
  },
  winken: {
    id: "winken",
    ort: "Bürgersteig, Ecke Lindenstraße",
    zeit: "7:44 Uhr",
    bild: img02,
    lines: [
      { speaker: "ich", text: "Ich hebe die Hand. Eine kleine Bewegung, kaum mehr als ein Zucken." },
      { speaker: "ich", text: "Hanna sieht mich. Eine Sekunde lang ist da etwas in ihrem Gesicht — vielleicht das Lächeln vom letzten Sommer. Vielleicht nur das Licht." },
      { speaker: "umwelt", text: "Dann dreht sie sich weg. Schnell. Als hätte sie Angst, jemand könnte es gesehen haben." },
    ],
    choices: [
      { label: "Ihr nachgehen und sie ansprechen", to: "nachgehen", deltas: { vertrauen: -1, scham: 1 } },
      { label: "Stehenbleiben und warten, bis sie weg ist", to: "warten", deltas: { scham: 1 } },
    ],
  },
  senken: {
    id: "senken",
    ort: "Bürgersteig, vor Bäcker Krüger",
    zeit: "7:46 Uhr",
    bild: img03,
    lines: [
      { speaker: "ich", text: "Ich schaue auf meine Schuhe. Die linke Sohle löst sich. Ich zähle die Pflastersteine — eins, zwei, drei." },
      { speaker: "umwelt", text: "Hanna geht vorbei, ohne stehenzubleiben. Ihr Mantel streift meinen Ärmel." },
      { speaker: "ich", text: "Im Schaufenster der Bäckerei spiegelt sich mein Gesicht und der Stern. Beides gehört zu mir. Beides will ich nicht sehen." },
    ],
    choices: [
      { label: "Weiter zur Schule (du darfst hin, aber nur in den Hinterhof)", to: "schule" },
      { label: "Umkehren und nach Hause gehen", to: "heim", deltas: { scham: 1 } },
    ],
  },
  verdecken: {
    id: "verdecken",
    ort: "Bürgersteig, Ecke Lindenstraße",
    zeit: "7:45 Uhr",
    bild: img04,
    lines: [
      { speaker: "ich", text: "Ich schiebe die Schultasche vor die Brust. Der Riemen schneidet ein." },
      { speaker: "umwelt", text: "Es funktioniert. Eine Frau mit Einkaufsnetz nickt mir zu, wie man einem normalen Kind zunickt." },
      { speaker: "ich", text: "Mama hat gesagt, ich soll es nicht tun. „Wenn sie dich erwischen, ist es schlimmer.“ Aber für drei Schritte war ich wieder nur ein Kind." },
    ],
    choices: [
      { label: "Die Tasche unten lassen, weiter so zur Schule", to: "schule_versteckt", deltas: { geheimnislast: 1 } },
      { label: "Die Tasche zurück auf den Rücken nehmen", to: "schule", deltas: { scham: 1 } },
    ],
  },
  nachgehen: {
    id: "nachgehen",
    ort: "Vor der Schule",
    zeit: "7:55 Uhr",
    bild: img05,
    lines: [
      { speaker: "ich", text: "„Hanna.“ Meine Stimme ist leiser als gewollt." },
      { speaker: "hanna", text: "Du sollst nicht mit mir reden, Mira. Vater sagt, das geht jetzt nicht mehr." },
      { speaker: "hanna", text: "Es tut mir leid." },
      { speaker: "umwelt", text: "Sie geht weiter. Ich bleibe stehen, bis die Glocke läutet — eine Glocke, die nicht mehr für mich gemeint ist." },
    ],
    end: {
      titel: "Ende der Szene · „Es tut mir leid“",
      nachklang:
        "Das war ein Satz, den ich mein Leben lang nicht vergessen werde. Nicht, weil er grausam war. Sondern weil er ehrlich war.",
    },
  },
  warten: {
    id: "warten",
    ort: "Bürgersteig",
    zeit: "7:50 Uhr",
    bild: img02,
    lines: [
      { speaker: "ich", text: "Ich warte, bis Hannas Mantel um die Ecke verschwindet. Erst dann gehe ich weiter." },
      { speaker: "ich", text: "Es ist ein neues Wissen: dass ich jetzt diejenige bin, die warten muss, bis andere fertig sind mit dem Sehen." },
    ],
    end: {
      titel: "Ende der Szene · Das Warten",
      nachklang: "Manche Dinge lernt man an einem Morgen. Und sie bleiben für den Rest des Lebens.",
    },
  },
  schule: {
    id: "schule",
    ort: "Hinterhof der Volksschule",
    zeit: "8:05 Uhr",
    bild: img06,
    lines: [
      { speaker: "umwelt", text: "Im Hinterhof stehen noch drei andere Kinder mit Stern. Niemand spricht. Frau Bender, die Lehrerin, kommt nicht heraus." },
      { speaker: "junge", text: "Heute auch nicht." },
      { speaker: "ich", text: "Ich nicke." },
    ],
    end: {
      titel: "Ende der Szene · Heute auch nicht",
      nachklang: "Ich werde noch oft im Hinterhof stehen. Bis es eines Tages auch den Hinterhof nicht mehr gibt.",
    },
  },
  schule_versteckt: {
    id: "schule_versteckt",
    ort: "Vor dem Schultor",
    zeit: "8:00 Uhr",
    bild: img05,
    lines: [
      { speaker: "umwelt", text: "Am Tor steht Herr Adler, der Hausmeister. Er sieht mich. Sieht die Tasche. Sieht, wie ich sie halte." },
      { speaker: "ich", text: "Er sagt nichts. Er macht eine kleine Bewegung mit dem Kinn — Richtung Hinterhof." },
      { speaker: "ich", text: "Ich gehe dorthin, mit der Tasche immer noch vor der Brust. Ich weiß nicht, ob er mich beschützt hat oder mich verachtet." },
    ],
    end: {
      titel: "Ende der Szene · Die Bewegung des Kinns",
      nachklang: "Es gibt Gesten, die kleiner sind als ein Wort. Und schwerer als ein Urteil.",
    },
  },
  heim: {
    id: "heim",
    ort: "Treppenhaus, Lindenstraße 14",
    zeit: "8:10 Uhr",
    bild: img07,
    lines: [
      { speaker: "umwelt", text: "Mama öffnet die Tür, bevor ich klingeln muss. Sie hat mich vom Fenster aus gesehen." },
      { speaker: "ich", text: "Sie sagt nichts. Sie nimmt mir den Mantel ab, hängt ihn auf, glättet den Stern mit der Hand." },
      { speaker: "ich", text: "Dann setzt sie Wasser auf, als wäre nichts. Als wäre dies nicht der erste Tag, an dem ich nicht in die Schule gegangen bin, weil ich nicht konnte." },
    ],
    end: {
      titel: "Ende der Szene · Wasser aufsetzen",
      nachklang: "Manche Tage hören nicht auf. Sie werden nur leiser weitergetragen, von einer Tasse zur nächsten.",
    },
  },
};

const initial: State = { scham: 0, geheimnislast: 0, vertrauen: 0 };

const speakerLabel: Record<NonNullable<Line["speaker"]>, string> = {
  ich: "Mira (ich)",
  mama: "Mama",
  hanna: "Hanna",
  junge: "Ein Junge mit zu großen Schuhen",
  umwelt: "",
};

function PrototypePage() {
  const [nodeId, setNodeId] = useState("start");
  const [state, setState] = useState<State>(initial);
  const [steps, setSteps] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const [started, setStarted] = useState(false);

  const node = nodes[nodeId];
  const currentLines = node.lines.slice(0, lineIdx + 1);
  const allRevealed = lineIdx >= node.lines.length - 1;
  const isEnd = !!node.end;

  // Reset line index when entering a new node
  useEffect(() => {
    setLineIdx(0);
  }, [nodeId]);

  const advance = () => {
    if (!allRevealed) setLineIdx((i) => i + 1);
  };

  const choose = (c: Choice) => {
    if (c.deltas) {
      setState((s) => ({
        scham: s.scham + (c.deltas?.scham ?? 0),
        geheimnislast: s.geheimnislast + (c.deltas?.geheimnislast ?? 0),
        vertrauen: s.vertrauen + (c.deltas?.vertrauen ?? 0),
      }));
    }
    setSteps((n) => n + 1);
    setNodeId(c.to);
  };

  const reset = () => {
    setNodeId("start");
    setState(initial);
    setSteps(0);
    setLineIdx(0);
    setStarted(true);
  };

  const stateChips = useMemo(() => {
    const chips: { label: string; value: number }[] = [];
    if (state.scham > 0) chips.push({ label: "Scham", value: state.scham });
    if (state.geheimnislast > 0) chips.push({ label: "Geheimnislast", value: state.geheimnislast });
    if (state.vertrauen !== 0) chips.push({ label: "Vertrauen", value: state.vertrauen });
    return chips;
  }, [state]);

  if (!started) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center px-6">
        <div className="max-w-xl text-center space-y-6">
          <p className="text-xs uppercase tracking-[0.3em] text-accent">Prototyp · Szene 01</p>
          <h1 className="text-4xl md:text-5xl">Auf dem Schulweg</h1>
          <p className="text-muted-foreground leading-relaxed text-balance">
            Du bist Mira Lindner, neun Jahre alt. Berlin, Herbst 1941. Du erlebst diesen Morgen aus
            ihrer Sicht — durch ihre Augen, mit ihrer Stimme. Lies in Ruhe. Klicke, um weiterzugehen.
            Deine Entscheidungen verändern, was du fühlst, und was du mitnimmst.
          </p>
          <div className="pt-4 flex justify-center">
            <Button onClick={() => setStarted(true)} size="lg">
              Szene betreten
            </Button>
          </div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground/70 pt-6">
            Inhaltliche Hinweise: Ausgrenzung, Antisemitismus, kindliche Angst.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-foreground">
      {/* Background scene */}
      <div
        key={nodeId}
        className="absolute inset-0 bg-cover bg-center scene-fade"
        style={{ backgroundImage: `url(${node.bild})` }}
      />
      {/* Vignette + bottom gradient for text legibility */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.55)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-3/5 pointer-events-none bg-gradient-to-t from-black via-black/85 to-transparent" />

      {/* Top HUD */}
      <header className="absolute top-0 inset-x-0 px-5 md:px-8 pt-5 md:pt-6 flex items-start justify-between gap-4 text-white/90">
        <div className="text-[10px] md:text-xs uppercase tracking-[0.25em] leading-relaxed">
          <div className="text-accent">{node.ort}</div>
          <div className="text-white/60">{node.zeit}</div>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {stateChips.map((c) => (
            <span
              key={c.label}
              className="text-[10px] uppercase tracking-[0.2em] px-2.5 py-1 rounded-sm border border-white/20 bg-black/40 backdrop-blur-sm"
            >
              {c.label} · {c.value}
            </span>
          ))}
        </div>
      </header>

      {/* Bottom dialogue / choice panel */}
      <div className="absolute inset-x-0 bottom-0 px-4 md:px-8 pb-6 md:pb-10">
        <div className="mx-auto max-w-3xl">
          {/* Lines stack */}
          <div
            onClick={advance}
            className={`space-y-3 mb-5 ${!allRevealed ? "cursor-pointer" : ""}`}
          >
            {currentLines.map((l, i) => {
              const isLast = i === currentLines.length - 1;
              const isDialogue = l.speaker && l.speaker !== "umwelt";
              const isIch = l.speaker === "ich";
              return (
                <div
                  key={`${nodeId}-${i}`}
                  className={`line-in ${isLast ? "" : "opacity-70"}`}
                >
                  {isDialogue && (
                    <div
                      className={`text-[10px] uppercase tracking-[0.25em] mb-1 ${
                        isIch ? "text-accent" : "text-white/60"
                      }`}
                    >
                      {speakerLabel[l.speaker!]}
                    </div>
                  )}
                  <p
                    className={`text-balance leading-relaxed ${
                      isDialogue
                        ? `text-lg md:text-xl ${isIch ? "text-white" : "text-white/95 italic"}`
                        : "text-base md:text-lg text-white/80"
                    }`}
                  >
                    {l.text}
                  </p>
                </div>
              );
            })}

            {!allRevealed && (
              <div className="pt-1 text-[10px] uppercase tracking-[0.3em] text-white/50 animate-pulse">
                Weiter ▾
              </div>
            )}
          </div>

          {/* Choices or end */}
          {allRevealed && !isEnd && node.choices && (
            <div className="grid gap-2 md:gap-3 line-in">
              {node.choices.map((c) => (
                <button
                  key={c.label}
                  onClick={() => choose(c)}
                  className="group w-full text-left rounded-sm border border-white/25 bg-black/55 hover:bg-black/75 hover:border-accent backdrop-blur-sm transition-colors px-5 py-3.5 text-white text-sm md:text-base"
                >
                  <span className="text-accent mr-3 group-hover:translate-x-0.5 inline-block transition-transform">
                    ›
                  </span>
                  {c.label}
                </button>
              ))}
            </div>
          )}

          {allRevealed && isEnd && node.end && (
            <aside className="rounded-sm border border-accent/50 bg-black/65 backdrop-blur-sm p-5 md:p-6 line-in">
              <p className="text-[10px] uppercase tracking-[0.25em] text-accent mb-2">
                {node.end.titel}
              </p>
              <p className="italic text-white/85 mb-5 leading-relaxed">{node.end.nachklang}</p>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" onClick={reset}>
                  Szene neu beginnen
                </Button>
                <span className="text-[11px] uppercase tracking-[0.2em] text-white/50">
                  Schritte: {steps}
                </span>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}

export default PrototypePage;