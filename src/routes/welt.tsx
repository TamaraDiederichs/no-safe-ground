import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Callout } from "@/components/Page";

export const Route = createFileRoute("/welt")({
  head: () => ({
    meta: [
      { title: "Welt & Atmosphäre — No Safe Ground" },
      { name: "description", content: "Setting, Zeitachse, Audio- und Bildgestaltung." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 04"
      title="Welt & Atmosphäre"
      intro="Eine deutsche Stadt, deren Name nie genannt wird. Sie soll typisch sein, nicht spezifisch — und damit jeden Ort meinen können."
    >
      <Section title="Setting">
        <Bullets
          items={[
            <><strong>Ort:</strong> Mittelgroße deutsche Stadt mit jüdischer Gemeinde, Wohnvierteln, einem Bahnhof, einem Fluss.</>,
            <><strong>Zeitraum:</strong> 1938 bis 1945, anschließend Zeitsprung in die Gegenwart (ca. 2024).</>,
            <><strong>Räume:</strong> Wohnung, Treppenhaus, Hinterhof, Werkstatt, Versteck unter dem Dach, später Sammellager, Zug, Wald, Behördenflur, Wohnzimmer im Heute.</>,
          ]}
        />
      </Section>

      <Section title="Visuelle Sprache">
        <p>
          Reduzierte 2.5D-Ästhetik in gedämpften Erdtönen. Texturen wirken wie
          handkolorierte Archivfotografien. Beleuchtung kommt fast immer aus einer
          Quelle: Lampe, Fenster, Türspalt. Gesichter werden selten frontal gezeigt
          — oft nur Hände, Schatten, Silhouetten.
        </p>
        <Bullets
          items={[
            "Farbpalette: Sepia, Anthrazit, Rost, gedämpftes Ocker — siehe Designsystem dieses Dokuments.",
            "Bewegung der Kamera: ruhig, manchmal starr. Keine Schockschnitte.",
            "Symbolik dezent: ein Koffer, eine Brosche, ein Stück Brot — Objekte tragen Bedeutung über Akte hinweg.",
          ]}
        />
      </Section>

      <Section title="Sound Design">
        <Bullets
          items={[
            "Diegetisches Ambiente dominiert: ferne Schritte, Glas, Wasser, Wind, vereinzelte Schüsse außerhalb des Bildes.",
            "Sprache ist gedämpft, oft halbverständlich — wie durch eine Wand.",
            "Musik ist sparsam: einzelne Klavier- oder Streichertöne, nie melodramatisch.",
            "Stille ist eine Klangfarbe. Manche Szenen haben kein Ambient.",
          ]}
        />
      </Section>

      <Callout label="Was bewusst fehlt">
        Keine Hakenkreuze in Detailaufnahme. Keine Lager­darstellungen von innen.
        Keine Folter­szenen. Gewalt geschieht außerhalb des Bildausschnitts oder
        wird durch Tonebene angedeutet.
      </Callout>
    </Page>
  ),
});