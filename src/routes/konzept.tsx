import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets } from "@/components/Page";

export const Route = createFileRoute("/konzept")({
  head: () => ({
    meta: [
      { title: "Spielkonzept — No Safe Ground" },
      { name: "description", content: "Genre, Perspektive, Plattform und grundlegende Spielidee." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 03"
      title="Spielkonzept"
      intro="Ein narratives Drama, dessen primäres Material Sprache, Stille und Entscheidung ist."
    >
      <Section title="Eckdaten">
        <div className="grid sm:grid-cols-2 gap-4 not-prose">
          {[
            ["Genre", "Narrative Serious Game · Decision-based Drama"],
            ["Perspektive", "Single-Player, story-driven, First-Person-Erzählung"],
            ["Zielgruppe", "16+ (Sekundarstufe II, Erwachsenenbildung)"],
            ["Plattform", "PC (Windows, macOS, Linux) · Steam & itch.io"],
            ["Spielzeit", "ca. 4–6 Stunden, in Sitzungen spielbar"],
            ["Sprache", "Deutsch (Originalfassung), englische Lokalisierung"],
          ].map(([k, v]) => (
            <div key={k} className="border border-border bg-card/40 p-4">
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">{k}</p>
              <p className="mt-1 text-sm">{v}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Kernschleife">
        <p>
          Beobachten — Zuhören — Entscheiden — Tragen. Es gibt keine Aktionsphasen
          im klassischen Sinn. Das Spiel besteht aus szenischen Tableaus: kleinen
          Räumen, in denen wenige Handlungen möglich sind, gefolgt von Dialog- und
          Entscheidungsmomenten. Jede Entscheidung verändert leise das Geflecht aus
          Beziehungen, Vertrauen und innerem Zustand.
        </p>
      </Section>

      <Section title="Designphilosophie">
        <Bullets
          items={[
            "Restriktion vor Freiheit: Bewegungsräume sind eng, Optionen begrenzt.",
            "Zeit als Ressource der Bedrohung, nicht der Optimierung.",
            "Entscheidungen ohne Vorschau auf Konsequenzen.",
            "Abwesenheit als Gestaltungselement: Schweigen, Leerstellen, Auslassungen.",
          ]}
        />
      </Section>
    </Page>
  ),
});