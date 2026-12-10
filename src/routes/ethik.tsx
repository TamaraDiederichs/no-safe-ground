import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Callout } from "@/components/Page";

export const Route = createFileRoute("/ethik")({
  head: () => ({
    meta: [
      { title: "Ethische Leitlinien — No Safe Ground" },
      { name: "description", content: "Verpflichtende ethische Prinzipien für Entwicklung und Vermittlung." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 02"
      title="Ethische Leitlinien"
      intro="Diese Prinzipien sind nicht verhandelbar. Sie gehen jeder Designentscheidung voraus."
    >
      <Section title="Grundsätze">
        <Bullets
          items={[
            <><strong>Respekt vor den Toten und Überlebenden.</strong> Keine Trivialisierung, keine Ästhetisierung des Leids.</>,
            <><strong>Keine Täter:innen­perspektive als primäre Identifikationsrolle.</strong> Täter erscheinen ausschließlich als Gegenüber, nie als steuerbare Figur.</>,
            <><strong>Keine Belohnung „guter" Entscheidungen.</strong> Folgen sind ambivalent, oft verzögert, manchmal ungerecht.</>,
            <><strong>Fokus auf menschliche Erfahrung.</strong> Nicht auf Spektakel, nicht auf historische Sensation.</>,
            <><strong>Verzicht auf reale Namen und Orte mit Vereinnahmungs­potential.</strong> Die Stadt bleibt fiktiv-typisch.</>,
          ]}
        />
      </Section>

      <Section title="Begleitmaterial (in Planung) & Triggerwarnungen">
        <Bullets
          items={[
            "Vor Spielstart erscheint eine inhaltliche Vorwarnung mit Themenliste (Verfolgung, Tod, sexualisierte Bedrohung in Andeutungen, Suizidgedanken).",
            "Eine jederzeit erreichbare Pause-Funktion mit Hinweis auf Hilfsangebote (z. B. Telefonseelsorge).",
            "Vision: Ein pädagogisches Begleitheft für Schule und außerschulische Bildungsveranstaltungen mit Quellenverweisen ist in Planung und noch nicht verfügbar.",
            "Geplant: Kooperation mit Gedenkstätten zur historischen und pädagogischen Begleitung einer Weiterentwicklung. Eine solche Kooperation besteht derzeit nicht.",
          ]}
        />
      </Section>

      <Callout label="Verbote in der Produktion">
        Keine Trophäen, kein Highscore, keine Achievements. Keine Werbung. Kein
        Multiplayer. Keine generative KI für Gesichter realer Opfer.
      </Callout>
    </Page>
  ),
});