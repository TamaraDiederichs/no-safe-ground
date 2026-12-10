import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Callout } from "@/components/Page";

export const Route = createFileRoute("/vision")({
  head: () => ({
    meta: [
      { title: "Vision & Ziele — No Safe Ground" },
      { name: "description", content: "Die pädagogischen, emotionalen und ethischen Ziele des Spiels." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 01"
      title="Vision & Ziele"
      intro="No Safe Ground ist kein Unterhaltungsspiel. Es ist ein digitales Mahnmal in spielbarer Form — ein Werkzeug für Bildung, emotionale Auseinandersetzung und stilles Erinnern."
    >
      <Section title="Was das Spiel vermitteln will">
        <Bullets
          items={[
            <><strong>Alltag unter Bedrohung.</strong> Die zermürbende Beständigkeit des Drucks, die kein dramatisches Ereignis, sondern eine Atmosphäre ist.</>,
            <><strong>Komplexität von Entscheidungen.</strong> Es gibt keine richtigen Antworten — nur unterschiedlich schwer zu tragende.</>,
            <><strong>Psychische Last.</strong> Trauma, Scham, Schuldgefühle der Überlebenden — auch lange nach 1945.</>,
            <><strong>Empathie & historisches Verstehen.</strong> Begegnung statt Belehrung.</>,
            <><strong>Kritik der „Wiedergutmachung".</strong> Bürokratische Demütigung, materielle Aufrechnung von Leid, Leerstelle der moralischen Geste.</>,
          ]}
        />
      </Section>

      <Section title="Was das Spiel nicht ist">
        <Bullets
          items={[
            <>Keine Biografie einer realen Person — die Hauptfigur ist eine respektvolle Verdichtung aus Zeitzeug:innen­interviews.</>,
            <>Kein Spiel mit Punkten, Belohnungen, Game-Over-Bildschirmen oder „guten Enden".</>,
            <>Keine Identifikation mit Tätern. Die Täterperspektive bleibt dem Spieler verschlossen.</>,
            <>Keine Dramatisierung des Leids zur Unterhaltung.</>,
          ]}
        />
      </Section>

      <Callout label="Designprinzip">
        Wo ein klassisches Spiel <em>Agency</em> verspricht, gewährt No Safe Ground sie nur
        sparsam. Hilflosigkeit ist eine Spielmechanik.
      </Callout>
    </Page>
  ),
});