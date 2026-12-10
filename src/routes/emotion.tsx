import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Callout } from "@/components/Page";

export const Route = createFileRoute("/emotion")({
  head: () => ({
    meta: [
      { title: "Emotionales Design — No Safe Ground" },
      { name: "description", content: "Zielgefühle, Pacing und Schutzmechanismen für die Spielenden." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 07"
      title="Emotionales Design"
      intro="Ziel ist nicht Schock, sondern Unbehagen, das Reflexion ermöglicht."
    >
      <Section title="Zielgefühle">
        <Bullets
          items={[
            "Beklemmung statt Spannung.",
            "Mitgefühl statt Mitleid.",
            "Ohnmacht ohne Resignation.",
            "Stille Trauer statt Katharsis.",
          ]}
        />
      </Section>

      <Section title="Pacing">
        <p>
          Lange Atemzüge zwischen den Szenen. Die Spielenden müssen oft warten, bis
          ein Geräusch verklingt, bevor weitergeklickt werden kann. Manchmal steht
          eine Szene minutenlang still, bevor etwas geschieht.
        </p>
      </Section>

      <Section title="Schutz der Spielenden">
        <Bullets
          items={[
            "Pause-Funktion mit Atem-Animation und Hinweis auf Hilfsangebote.",
            "Optionale „Stille Begleitung“: ein zweiter Modus mit zusätzlicher Erzählerstimme, der durch besonders schwere Sequenzen führt.",
            "Inhaltliche Hinweise vor jedem Akt — abschaltbar, aber nicht verspottet.",
            "Beendigungs­ritual: Am Ende jeder Sitzung erscheint ein Schwarzbild mit dem Satz „Sie können jetzt aufstehen.“",
          ]}
        />
      </Section>

      <Callout label="Was wir vermeiden">
        Keine Jump-Scares. Keine Erlösungs-Musik. Keine pathetischen Streicher
        beim Tod einer Figur. Tod wird in Stille gezeigt, oft nur als nicht mehr
        anwesend in der nächsten Szene.
      </Callout>
    </Page>
  ),
});