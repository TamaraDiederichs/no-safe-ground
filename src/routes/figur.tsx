import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Quote } from "@/components/Page";

export const Route = createFileRoute("/figur")({
  head: () => ({
    meta: [
      { title: "Hauptfigur — No Safe Ground" },
      { name: "description", content: "Charakterprofil der Spielfigur Mira Lindner." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 05"
      title="Hauptfigur · Mira Lindner"
      intro="Mira ist neun Jahre alt, als das Spiel beginnt, und über achtzig im letzten Kapitel. Sie ist eine fiktive Verdichtung mehrerer Zeitzeug:innen­biografien, keine reale Person."
    >
      <Section title="Profil">
        <Bullets
          items={[
            <><strong>Name:</strong> Mira Lindner (geboren 1932 in einer kleinen Stadt im besetzten Osteuropa).</>,
            <><strong>Hintergrund:</strong> Kind einer jüdischen Mutter (Elsa) und eines christlichen Vaters (Karl) — eine gemischt-religiöse Familie, die anfangs hofft, die Verfolgung möge vorübergehen.</>,
            <><strong>Bruder:</strong> Leon, jünger, der nicht überlebt.</>,
            <><strong>Status im Spiel:</strong> Kind in Akt I–IV, Jugendliche in Akt V, Erwachsene und schließlich Greisin in Akt VI und im Interview.</>,
            <><strong>Stimme:</strong> Eine erwachsene Erzählstimme aus der Gegenwart kommentiert sparsam — das spielende Kind selbst spricht wenig.</>,
          ]}
        />
      </Section>

      <Section title="Innere Konflikte">
        <p>
          Miras zentrales Thema ist <strong>Identität unter Zwang</strong>. Sie wächst
          in einer Familie auf, in der zwei Religionen nebeneinander existierten —
          und erlebt, wie eine dieser Identitäten zur Todesgefahr wird. Im Versteck,
          im Waisenhaus, mit gefälschten Papieren muss sie lernen, jemand anderes zu
          sein. Die Frage, wer sie eigentlich ist, bleibt ein Leben lang offen.
        </p>
        <Quote source="Mira, Erzählstimme im Prolog">
          Ich habe mich später oft gefragt, ob ich überlebt habe, weil ich Glück
          hatte. Aber Glück ist das falsche Wort. Es war Lücke.
        </Quote>
      </Section>

      <Section title="Charakterbogen">
        <Bullets
          items={[
            "Kapitel 1: Kind. Versteht, dass die Erwachsenen Angst haben, ohne den Grund zu fassen.",
            "Kapitel 2: Allein. Lernt, sich unsichtbar zu machen, einen falschen Namen zu tragen, fremde Gebete zu sprechen.",
            "Kapitel 3: Ghetto. Verliert das Vertrauen, dass Erwachsene sie schützen können.",
            "Kapitel 4: Verstecken. Trägt ein Kreuz um den Hals, das ihr nicht gehört. Schweigt, um zu überleben.",
            "Kapitel 5: Befreiung. Begreift, dass das Ende des Krieges nicht das Ende des Verlusts ist.",
            "Kapitel 6: Erwachsene. Entscheidet — vielleicht erst nach Jahrzehnten — ob sie spricht oder schweigt.",
          ]}
        />
      </Section>
    </Page>
  ),
});