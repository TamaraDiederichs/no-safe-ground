import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Callout } from "@/components/Page";

export const Route = createFileRoute("/ui")({
  head: () => ({
    meta: [
      { title: "UI & Spielführung — No Safe Ground" },
      { name: "description", content: "Konzept für Bedienoberfläche, Tutorials und Spielerführung." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 11"
      title="UI & Spielführung"
      intro="Das Interface verschwindet, wo es nicht nötig ist. Was bleibt, ist Stille mit Möglichkeiten."
    >
      <Section title="Hauptmenü">
        <Bullets
          items={[
            "Statisches Schwarzbild mit Titel und vier Optionen: Beginnen · Fortsetzen · Stille Begleitung · Hilfe.",
            "Keine Animationen, keine Musik im Menü — nur leises Raumton-Ambient.",
            "Trigger-Warnung wird vor jedem ersten Spielstart eingeblendet, akustisch ruhig vorgelesen.",
          ]}
        />
      </Section>

      <Section title="In-Game HUD">
        <Bullets
          items={[
            "Kein HUD im klassischen Sinn. Keine Lebensanzeige, keine Mini-Karte, keine Quest-Marker.",
            "Cursor-System: Bei Interaktion erscheint dezent ein Punkt. Bei Sprache eine kleine Linie.",
            "Untertitel sind permanent aktiv und nicht abschaltbar — Lesen ist Teil der Vermittlung.",
            "Pause-Schaltfläche links oben: ein leeres Quadrat. Beim Hovern erscheint „Atemraum“.",
          ]}
        />
      </Section>

      <Section title="Entscheidungs­dialog">
        <p>
          Wenn eine Entscheidung verlangt wird, dunkelt sich die Szene leicht ab.
          Die Optionen erscheinen als nüchterne Textzeilen ohne Icons. Es gibt
          keinen Timer — die Spielenden dürfen so lange warten, wie sie müssen.
          Hat eine Option eine Vor­bedingung, ist sie dennoch sichtbar, aber
          ausgegraut, mit dem Hinweis: <em>nicht möglich</em>.
        </p>
      </Section>

      <Section title="Tagebuch">
        <p>
          Mira führt ein Tagebuch. Es ist die einzige UI-Sammelstelle. Einträge
          erscheinen automatisch — die Spielenden schreiben sie nicht. Sie können
          jederzeit zurückgeblättert werden.
        </p>
      </Section>

      <Section title="Onboarding">
        <p>
          Es gibt kein Tutorial-Pop-up. Die ersten zehn Minuten sind eine geführte
          Einleitung in eine ruhige Szene — Mira im Buchladen, ein einziges
          interagierbares Buch, ein einziges Gespräch. Das Spiel zeigt seine
          Sprache, indem es sie spricht.
        </p>
      </Section>

      <Callout label="Barrierefreiheit">
        Voll skalierbare Schrift, Untertitel mit drei Größenstufen, dyslexie­freundliche
        Schriftvariante, vollständige Tastatur­steuerung, Audio-Beschreibung
        wichtiger Bildinhalte für blinde Spielende.
      </Callout>
    </Page>
  ),
});