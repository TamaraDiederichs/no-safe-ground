import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Quote, Callout } from "@/components/Page";

export const Route = createFileRoute("/nachkrieg")({
  head: () => ({
    meta: [
      { title: "Nachkriegszeit & Interview — No Safe Ground" },
      { name: "description", content: "Konzept für Akt V und das verpflichtende fiktive Interview in der Gegenwart." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 10"
      title="Nachkriegszeit & das Interview"
      intro="Akt V (Befreiung) und Akt VI (Was nicht zu reparieren ist) führen aus dem Krieg in eine Welt, die weiterläuft, als wäre nichts gewesen — und schließlich in einen Raum, der keine Spielmechanik mehr kennt: das Gespräch."
    >
      <Section title="Akt V · Befreiung (1945) — Aufbau">
        <Bullets
          items={[
            "Szene 1 · Rückkehr. Die Wohnung ist anderweitig vergeben. Eine fremde Familie öffnet die Tür.",
            "Szene 2 · Listen. Mira sucht Namen auf Aushängen von Hilfs­organisationen. Manche fehlen. Manche sind durchgestrichen.",
            "Szene 3 · Die Nachbarin. „Wir haben nichts gewusst.“ — Spielende dürfen antworten oder schweigen.",
            "Szene 4 · Bleiben oder gehen. Eine Schiffspassage nach Übersee wird angeboten. Mira muss entscheiden, ob Heimat noch ein Wort für sie ist.",
          ]}
        />
      </Section>

      <Section title="Akt VI · Was nicht zu reparieren ist (1946 / 47 — und danach) — Aufbau">
        <Bullets
          items={[
            "Szene 1 · Antrag. Erstes Formular. „Glauben Sie, dass Sie Ihren Schaden beziffern können?“",
            "Szene 2 · Begutachtung. Ein Arzt entscheidet, wie viel Trauma „nachweisbar“ ist.",
            "Szene 3 · Wiedersehen. Mira erkennt einen ehemaligen Lehrer der Hitlerjugend als jetzigen Schulrat. Er erkennt sie nicht.",
            "Szene 4 · Der Brief vom Amt (siehe Szenen-Kapitel). Eine Postanweisung erreicht sie. Annehmen, ablehnen, ignorieren oder verbrennen.",
            "Szene 5 · Eine Frage einer Schülerin. Jahrzehnte später, ein Brief: „Würden Sie uns von damals erzählen?“ — Spielende entscheiden über die Antwort.",
          ]}
        />
      </Section>

      <Section title="Mechanik der Bürokratie">
        <p>
          Akt V führt eine neue Mechanik ein: Formulare. Sie erscheinen im
          Vordergrund. Felder müssen ausgefüllt werden, doch viele Optionen sind
          unzureichend oder demütigend. Manche Felder verlangen, dass das
          Unaussprechliche in Kategorien gepresst wird:
        </p>
        <Quote>
          „Schaden an Körper und Gesundheit“ — bitte ankreuzen: ☐ leicht ☐ mittel ☐ schwer
        </Quote>
        <p>
          Spielende erleben hier eine veränderte Form von Ohnmacht: nicht mehr
          tödliche, sondern administrative.
        </p>
      </Section>

      <Section title="Der Zeitsprung">
        <p>
          Nach dem letzten Behördenbild: Schwarzbild. Datumsanzeige zählt vorwärts.
          1955. 1968. 1989. 2001. 2024. Die Bilder werden moderner — eine Wohnung
          in einer deutschen Stadt heute. Eine alte Frau am Fenster. Ihre Hände
          zittern leicht.
        </p>
      </Section>

      <Section title="Das verpflichtende Interview">
        <p>
          Eine junge Interviewerin — die Spielenden hören nur ihre Stimme aus dem
          Off — sitzt mit Mira in deren Wohnzimmer. Auf dem Tisch: ein Glas Wasser,
          ein Aufnahmegerät. Keine Wahl­optionen mehr. Nur Zuhören.
        </p>

        <Callout label="Verpflichtende Themen des Interviews">
          <ul className="space-y-2 text-sm mt-1">
            <li>· Reflexion über die im Spiel getroffenen Entscheidungen.</li>
            <li>· Kritische Auseinandersetzung mit dem Begriff „Wiedergutmachung“.</li>
            <li>· Trauma, das nicht endet, weil ein Krieg endet.</li>
            <li>· Erinnerung als Verantwortung der Lebenden.</li>
            <li>· Grenzen materieller Entschädigung.</li>
          </ul>
        </Callout>

        <h3 className="text-xl mt-8">Auszug · Interview-Skript</h3>

        <Quote source="Interviewerin">
          Frau Lindner, Sie haben damals einen Antrag gestellt. Wurde er bewilligt?
        </Quote>
        <Quote source="Mira (96)">
          Ein Teil. Für die Wohnung, die nicht mehr meine war. Für meinen Bruder
          nicht. Für ihn gab es kein Papier.
        </Quote>

        <Quote source="Interviewerin">
          Was hätten Sie sich gewünscht?
        </Quote>
        <Quote source="Mira">
          Dass mich jemand nach seinem Namen fragt. Niemand hat nach seinem Namen
          gefragt. Sie hatten Formulare. Sie hatten keine Fragen.
        </Quote>

        <Quote source="Interviewerin">
          Das Wort „Wiedergutmachung“ — was bedeutet es für Sie?
        </Quote>
        <Quote source="Mira">
          Es ist ein deutsches Wort. Es klingt, als ließe sich etwas reparieren.
          Aber wer etwas wiedergutmachen will, müsste zuerst eingestehen, dass es
          nicht gut zu machen ist. Das Wort kommt zu früh.
        </Quote>

        <Quote source="Interviewerin">
          Warum sprechen Sie heute, nach so langer Zeit?
        </Quote>
        <Quote source="Mira">
          Weil bald niemand mehr da sein wird, der sich erinnert. Dann werden Sie
          erinnern müssen. Das ist nicht angenehm. Aber es ist notwendig.
        </Quote>

        <p className="mt-8">
          Das Interview endet, ohne dass die Spielenden etwas tun müssen. Das
          Aufnahmegerät klickt aus. Schwarzbild. Eine einzige Texttafel:
        </p>

        <Quote>
          Diese Figur hat nicht gelebt. Die Geschichten, die sie erzählt, haben
          gelebt. Sie leben weiter, solange Sie sie weitererzählen.
        </Quote>
      </Section>

      <Section title="Mehrere Enden">
        <p>
          Das Interview ist immer Teil des Endes — doch je nach Spielverlauf
          variieren einzelne Antworten Miras (z.B. ob sie den Brief vom Amt
          geöffnet, das Geld angenommen oder der Schülerin geantwortet hat).
          Die Grundbotschaft bleibt unverändert. Es gibt keine „besseren“ und
          „schlechteren“ Enden — nur unterschiedlich beladene. Vier
          Hauptvarianten kristallisieren sich heraus:
        </p>
        <Bullets
          items={[
            <><strong>Die Zeugin.</strong> Mira widmet ihr Leben der Aufklärung jüngerer Generationen. Sie spricht in Schulen, schreibt auf, lässt sich filmen. Das Interview ist ihr Vermächtnis.</>,
            <><strong>Die schweigende Überlebende.</strong> Mira überlebt körperlich, spricht aber nie öffentlich über die Vergangenheit. Im Interview antwortet sie kurz, manchmal gar nicht. Die Stille selbst wird zur Aussage.</>,
            <><strong>Exil.</strong> Mira verlässt Europa endgültig und beginnt anderswo neu. Das Interview findet in einer fremden Sprache statt; manche Worte fehlen ihr für immer.</>,
            <><strong>Die Last der Erinnerung.</strong> Mira nimmt die Entschädigung an und bleibt zugleich überzeugt, dass nichts wieder­gutgemacht werden kann. Das Interview ist von Müdigkeit und Wut zugleich getragen.</>,
          ]}
        />
        <Callout label="Schlusssatz des Spiels">
          Das Spiel präsentiert Überleben nicht als Sieg. Es fragt: Wie lebt man
          weiter, nachdem man alles verloren hat? Und welche Verantwortung tragen
          die nachfolgenden Generationen, sich zu erinnern?
        </Callout>
      </Section>
    </Page>
  ),
});