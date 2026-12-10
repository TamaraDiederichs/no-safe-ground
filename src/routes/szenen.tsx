import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Callout } from "@/components/Page";

export const Route = createFileRoute("/szenen")({
  head: () => ({
    meta: [
      { title: "Szenen & Dialoge — No Safe Ground" },
      { name: "description", content: "Fünf voll ausgearbeitete Szenen mit Dialog und moralischen Dilemmata." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 09"
      title="Szenen & Dialoge"
      intro="Fünf exemplarische Szenen aus den fünf Akten — vollständig mit Setting, Dialog und Spielentscheidungen."
    >
      <Scene
        no="1"
        act="Akt I"
        title="Auf dem Schulweg"
        setting="Herbst 1941. Schulhof. Mira (9) steht abseits. Die Kinder haben gestern noch mit ihr Murmeln gespielt. Heute kommt Tomek, der Sohn des Nachbarn, langsam auf sie zu — die anderen schauen aus der Entfernung."
      >
        <Dialog speaker="TOMEK" line="Mein Vater sagt, ich darf nicht mehr mit dir reden." />
        <Dialog speaker="MIRA" line="Warum?" />
        <Dialog speaker="TOMEK" line="Weiß ich nicht. Er hat es nur gesagt." />
        <Choices
          items={[
            "Schweigen. Sich umdrehen und langsam wegtreten.",
            "„Dann sag deinem Vater, ich rede auch nicht mehr mit dir.“",
            "Tomek die Murmel zurückgeben, die er gestern verloren hat.",
            "Fragen: „Bist du noch mein Freund, wenn niemand zuschaut?“",
          ]}
        />
        <Note>
          Keine Option ist „richtig“. Wer Option 4 wählt, sieht Tomek vielleicht
          später noch einmal — am Rand einer Razzia, ohne Reaktion. Das Spiel
          urteilt nicht, es zeigt nur, was geblieben ist.
        </Note>
      </Scene>

      <Scene
        no="2"
        act="Akt II"
        title="Im Waisenhaus"
        setting="Frühjahr 1942. Schlafsaal eines katholischen Waisenhauses. Schwester Agnes hat Mira als „Marysia“ aufgenommen. Nachts setzt sich Janek, ein Junge im Bett nebenan, auf. Er flüstert."
      >
        <Dialog speaker="JANEK" line="Du sprichst das Vaterunser falsch. Du sagst die Worte zu spät." />
        <Dialog speaker="MIRA" line="Ich bin nur müde." />
        <Dialog speaker="JANEK" line="Wie heißt du wirklich?" />
        <Choices
          items={[
            "„Marysia. So wie es im Buch steht.“",
            "„Mira.“ (den eigenen Namen flüstern)",
            "Schweigen. So tun, als wäre man eingeschlafen.",
            "Schwester Agnes wecken und Janek melden.",
          ]}
        />
        <Note>
          Option 2 ist die menschlichste — und die gefährlichste. Sie verändert
          nicht sofort etwas, doch sie bleibt im Spielzustand und kann Wochen
          später eine Razzia nach sich ziehen. Vertrauen ist hier kein Spielwert,
          sondern ein Risiko.
        </Note>
      </Scene>

      <Scene
        no="3"
        act="Akt III"
        title="Der zweite Halt"
        setting="Spätsommer 1943. Im Inneren eines überfüllten Viehwaggons. Es ist dunkel. Der Zug hat zum zweiten Mal gehalten. Miras Mutter Elsa kniet neben ihr und löst eine Bohle am Boden."
      >
        <Dialog speaker="ELSA (flüsternd)" line="Wenn ich dich runterlasse, lauf. Schau nicht zurück." />
        <Dialog speaker="MIRA" line="Komm mit. Bitte." />
        <Dialog speaker="ELSA" line="Ich komme nach. Ich verspreche es." />
        <Choices
          items={[
            "Sich hinunterlassen und sofort losrennen.",
            "Bleiben. Die Mutter nicht alleinlassen.",
            "Eine andere Frau im Waggon mitnehmen, die zugesehen hat.",
            "Hinunter, aber unter dem Waggon warten, bis die Mutter folgt.",
          ]}
        />
        <Note>
          Der erste Fluchtversuch ist bereits gescheitert; jemand wurde dafür
          geschlagen. Diese Szene ist die zweite Chance. Option 2 oder 4 können
          den Tod beider bedeuten — aber das Spiel macht das nicht zu einer
          Bestrafung. Im Interview wird Mira darauf zurückkommen.
        </Note>
      </Scene>

      <Scene
        no="4"
        act="Akt IV"
        title="Die Hundehütte"
        setting="Winter 1944. Hinterhof eines Bauernhofs. Mira und ihre Mutter dürfen über Nacht in der Hundehütte schlafen — der Hof gehört einem Helfer, das Haus ist nicht sicher. Der Hund, ein großer Mischling, knurrt."
      >
        <Dialog speaker="ELSA (flüsternd)" line="Streck die Hand vor. Ganz langsam. Lass ihn riechen." />
        <Dialog speaker="MIRA" line="Ich habe Angst." />
        <Dialog speaker="ELSA" line="Er hat auch Angst. Wir müssen alle drei still sein." />
        <Choices
          items={[
            "Die Hand ausstrecken — riskieren, dass er bellt.",
            "Das Stück Brot abgeben, das man für morgen aufgehoben hatte.",
            "Sich ganz an die Wand drücken und nicht atmen.",
            "Das Kreuz vom Hals nehmen und in die Tasche stecken — egal, wer einen findet.",
          ]}
        />
        <Note>
          Option 4 ist nur scheinbar nebensächlich. Das Kreuz hat Mira vor zwei
          Verstecken vor einer Kontrolle gerettet. Es nicht zu tragen ist
          ehrlicher — und im falschen Moment tödlich.
        </Note>
      </Scene>

      <Scene
        no="5"
        act="Akt VI"
        title="Der Brief vom Amt"
        setting="1953. Eine kleine Wohnung. Mira ist 21. Auf dem Tisch liegt eine Postanweisung des Wiedergutmachungs­amts und ein Begleitbrief in höflichem Behördendeutsch. Es ist niemand sonst da."
      >
        <Dialog speaker="ERZÄHLERIN (Voice-over)" line="Es war eine Summe, die so klein war, dass sie groß wirkte. Und so groß, dass sie beleidigend klein war." />
        <Dialog speaker="ERZÄHLERIN" line="Auf der Rückseite stand: „Schaden an Körper und Gesundheit — Stufe: mittel.“" />
        <Choices
          items={[
            "Den Brief öffnen und das Geld annehmen.",
            "Den Brief öffnen und das Geld zurückschicken.",
            "Den Brief ungeöffnet in die Schublade legen.",
            "Den Brief verbrennen — und einen anderen Brief schreiben, an niemanden bestimmten.",
          ]}
        />
        <Note>
          Keine Option ist edel, keine niedrig. Das Spiel zeigt nur: Es gibt
          keine Form der Annahme oder Ablehnung, die das Wort „Wiedergutmachung“
          einlösen würde. Die gewählte Antwort prägt den Ton des Schluss­interviews.
        </Note>
      </Scene>

      <Callout label="Hinweis zur Lektüre">
        Diese Szenen sind als spielbare Vignetten konzipiert. In der finalen
        Implementierung ergänzen Stimmaufnahmen, Ambient und stille Pausen den Text.
      </Callout>
    </Page>
  ),
});

function Scene({
  no, act, title, setting, children,
}: { no: string; act: string; title: string; setting: string; children: React.ReactNode }) {
  return (
    <Section title={`Szene ${no} · ${title}`}>
      <p className="text-[10px] uppercase tracking-[0.25em] text-accent">{act}</p>
      <p className="italic text-muted-foreground">{setting}</p>
      <div className="mt-4 space-y-2">{children}</div>
    </Section>
  );
}

function Dialog({ speaker, line }: { speaker: string; line: string }) {
  return (
    <p className="border-l border-border pl-4">
      <span className="text-[10px] uppercase tracking-[0.25em] text-accent block mb-1">{speaker}</span>
      <span className="text-foreground">{line}</span>
    </p>
  );
}

function Choices({ items }: { items: string[] }) {
  return (
    <div className="mt-6 border border-border bg-card/40 p-5">
      <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-3">
        Wahlmöglichkeiten
      </p>
      <ol className="space-y-2 text-sm">
        {items.map((it, i) => (
          <li key={i} className="flex gap-3">
            <span className="text-accent">{String(i + 1).padStart(2, "0")}</span>
            <span>{it}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs text-muted-foreground/80 italic mt-4 pl-4 border-l border-accent/40">
      {children}
    </p>
  );
}