import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Callout, Quote } from "@/components/Page";

export const Route = createFileRoute("/mechaniken")({
  head: () => ({
    meta: [
      { title: "Gameplay-Mechaniken — No Safe Ground" },
      { name: "description", content: "Entscheidungssysteme, Konsequenzen und bewusst eingeschränkte Handlungsfreiheit." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 06"
      title="Gameplay-Mechaniken"
      intro="Mechaniken sind hier ethische Werkzeuge. Jede Regel des Spiels ist eine Aussage über die dargestellte Welt."
    >
      <Section title="Entscheidungs­system">
        <Bullets
          items={[
            <><strong>Keine „richtigen" Antworten.</strong> Optionen sind moralisch ambivalent. Es gibt keinen Algorithmus für ein gutes Ergebnis.</>,
            <><strong>Verzögerte Konsequenzen.</strong> Eine Entscheidung in Akt 1 zeigt ihre Folge womöglich erst in Akt 4 — und nie deklariert als solche.</>,
            <><strong>Kein Score, kein Save-Scumming.</strong> Manuelles Speichern ist deaktiviert; das Spiel auto-speichert nach jeder Entscheidung. Wer rückgängig machen will, muss neu beginnen.</>,
            <><strong>Beziehungs- und Innenleben­matrix (unsichtbar).</strong> Vertrauen, Scham, Erschöpfung, Geheimnislast werden intern getrackt und beeinflussen Optionen.</>,
          ]}
        />
      </Section>

      <Section title="Eingeschränkte Spieler:innen­freiheit">
        <p>
          In bestimmten Szenen sind Optionen sichtbar, aber nicht wählbar — sie sind
          ausgegraut, bereits geschehen oder werden von einer anderen Figur
          übergangen. Das vermittelt das Erleben von Ohnmacht ohne moralische
          Belehrung.
        </p>
        <Quote>
          Du wolltest „Nein" sagen. Du hast es nicht.
        </Quote>
      </Section>

      <Section title="Beispiele für Entscheidungs­situationen">
        <Bullets
          items={[
            <><strong>Akt 1 — Schulhof:</strong> Eine Mitschülerin lacht über einen antisemitischen Witz. Optionen: schweigen · mitlachen · widersprechen · weggehen. Jede Option hat einen sozialen Preis.</>,
            <><strong>Akt 2 — Versteck:</strong> Der Helfer bittet darum, dass Mira mit ihrem Bruder nicht mehr spricht — die Stimme könnte gehört werden. Optionen: zustimmen · heimlich flüstern · dem Helfer widersprechen.</>,
            <><strong>Akt 3 — Sammellager:</strong> Eine ältere Frau bittet Mira, einen Brief weiterzugeben. Mira weiß nicht, ob es klug ist, etwas Geschriebenes bei sich zu haben.</>,
            <><strong>Akt 4 — Wald:</strong> Ein verwundeter Soldat liegt am Weg. Hilfe könnte sie verraten. Vorbeigehen kann sie sich später nicht vergeben.</>,
            <><strong>Akt 5 — Behörde:</strong> Im Antragsformular wird gefragt, was sie „verloren" habe. Optionen sind alle unzureichend.</>,
          ]}
        />
      </Section>

      <Callout label="Mechanik als Aussage">
        Die Mechanik <em>„Speichern nicht erlaubt"</em> ist keine Härte um der Härte
        willen. Sie verweigert die Fantasie, dass Geschichte korrigierbar sei.
      </Callout>
    </Page>
  ),
});