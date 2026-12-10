import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets } from "@/components/Page";

export const Route = createFileRoute("/story")({
  head: () => ({
    meta: [
      { title: "Story-Struktur — No Safe Ground" },
      { name: "description", content: "Sechs Kapitel von 1941 bis in die Nachkriegsjahre: Ausgrenzung, Alleinsein, Ghetto, Verstecken, Befreiung und das, was nicht zu reparieren ist." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 08"
      title="Story-Struktur"
      intro="Sechs Kapitel von 1941 bis 1947 und darüber hinaus. Kein klassischer Spannungsbogen — jedes Kapitel schließt mit einer Stille. Inspiriert von realen Zeugnissen Überlebender, ohne reale Namen oder Orte."
    >
      <Act
        n="I"
        title="Das Schweigen beginnt"
        years="1941"
        beats={[
          "Mira lebt mit Mutter, Vater und dem kleinen Bruder Leon in einer kleinen, von deutschen Truppen besetzten Stadt im Osten.",
          "Nachbar:innen grüßen nicht mehr. Klassen­kameraden weichen aus. Papiere entscheiden, wer sich frei bewegen darf.",
          "Erste Entscheidungen: die Identität verbergen, jemandem vertrauen, mit der Familie bleiben oder fliehen.",
          "Closing-Bild: eine erzwungene Räumung. Ein Elternteil verschwindet — off-screen, durch ein Geräusch erzählt.",
        ]}
      />
      <Act
        n="II"
        title="Allein"
        years="1942"
        beats={[
          "Von der Familie getrennt überlebt Mira allein auf den Straßen — Hunger, Kälte, Misstrauen.",
          "Schwester Agnes, eine katholische Nonne, nimmt sie in ein Waisenhaus auf. Mira bekommt einen neuen Namen, lernt fremde Gebete.",
          "Dilemmata: Welchem Erwachsenen vertraut man? Verrät man einem anderen Kind den eigenen Namen? Verlässt man das Heim, um nach Verwandten zu suchen?",
          "Closing-Bild: Mira spricht ihren wirklichen Namen leise gegen das Kissen, damit sie ihn nicht vergisst.",
        ]}
      />
      <Act
        n="III"
        title="Das Ghetto und der Zug"
        years="1943"
        beats={[
          "Das Versteck wird entdeckt. Mira und die wieder aufgefundene Mutter werden in ein abgeriegeltes Ghetto gebracht.",
          "Alltag aus Überfüllung, Hunger, Krankheit, Listen, Verschwinden. Spielende sehen Demütigungen, ohne eingreifen zu können.",
          "Ein Transportzug fährt vor. Im überfüllten Waggon planen Mutter und Kind, beim nächsten Halt zu fliehen.",
          "Der erste Versuch scheitert brutal — jemand anderes wird dafür geschlagen. Ein zweiter, später, gelingt.",
        ]}
      />
      <Act
        n="IV"
        title="Verstecken"
        years="1944"
        beats={[
          "Mutter und Kind ziehen von Versteck zu Versteck: leere Häuser, Scheunen, Kirchenkeller, einmal eine Hundehütte mit einem aggressiven Hund.",
          "Mira trägt ein christliches Kreuz, lernt gefälschte Papiere, leugnet ihre Herkunft in jedem fremden Gespräch.",
          "Entscheidungen: weiter verstecken, dem Widerstand vertrauen, sich von der Mutter trennen, um die Überlebenschancen zu erhöhen?",
          "Closing-Bild: Mira sagt ihren Namen lange nicht mehr laut. Sie weiß nicht mehr sicher, wem sie gehört.",
        ]}
      />
      <Act
        n="V"
        title="Befreiung"
        years="1945"
        beats={[
          "Der Krieg endet — die Erleichterung kommt nicht. Ganze Zweige der Familie sind ausgelöscht. Freund:innen bleiben verschwunden.",
          "Die Heimatstadt fühlt sich nicht mehr nach Heimat an. Nachbar:innen erinnern sich an nichts.",
          "Entscheidungen: in Europa bleiben oder auswandern? Öffentlich vom Erlebten sprechen oder schweigen? Einen Antrag auf Entschädigung stellen?",
          "Closing-Bild: Mira steht vor der eigenen alten Wohnungstür. Eine fremde Familie öffnet.",
        ]}
      />
      <Act
        n="VI"
        title="Was nicht zu reparieren ist"
        years="1946 – 1947 · und danach"
        beats={[
          "Jahre später versucht Mira, ein Leben wieder aufzubauen — Arbeit, Wohnung, vielleicht eine eigene Familie.",
          "Ein Brief vom Wiedergutmachungs­amt. Manche Überlebende nehmen das Geld. Andere lehnen ab. Beide Wege werden ohne Wertung gezeigt.",
          "Konflikt: Dankbarkeit für praktische Hilfe, Scham darüber, dass Geld den Verlust ersetzen soll, Wut über die Bürokratie.",
          "Spielende entscheiden, ob Erinnerung privat bleibt — oder ob Mira als öffentliche Zeugin zu jüngeren Generationen spricht. Das mündet in das verpflichtende Interview.",
        ]}
      />
    </Page>
  ),
});

function Act({ n, title, years, beats }: { n: string; title: string; years: string; beats: string[] }) {
  return (
    <Section title={`Akt ${n} · ${title}`}>
      <p className="text-xs uppercase tracking-[0.25em] text-accent">{years}</p>
      <Bullets items={beats} />
    </Section>
  );
}