import { createFileRoute } from "@tanstack/react-router";
import { Page, Section, Bullets, Callout } from "@/components/Page";

export const Route = createFileRoute("/technik")({
  head: () => ({
    meta: [
      { title: "Technische Umsetzung — No Safe Ground" },
      { name: "description", content: "Engine, Pipeline und Einsatz von Lovable und KI-Werkzeugen." },
    ],
  }),
  component: () => (
    <Page
      eyebrow="Kapitel 12"
      title="Technische Umsetzung"
      intro="Pragmatische Architektur für ein narratives Spiel mit hoher textueller Dichte und niedrigen Anforderungen an Echtzeit-3D."
    >
      <Section title="Engine-Empfehlung">
        <Bullets
          items={[
            <><strong>Primärwahl: Ren'Py oder Twine + Sugarcube</strong> für Prototyping der Dialog- und Entscheidungs­strukturen.</>,
            <><strong>Produktions­engine: Unity (URP, 2.5D)</strong> für die finale Version mit szenischen Tableaus, Audio-Layering und Pipeline-Integration.</>,
            <><strong>Alternative: Godot 4</strong> als Open-Source-Pfad mit ähnlichem 2.5D-Workflow.</>,
          ]}
        />
      </Section>

      <Section title="Datenmodell für Entscheidungen">
        <p>
          Sämtliche Entscheidungen werden als JSON-Knoten in einem Story-Graphen
          beschrieben. Innere Zustände (Vertrauen, Scham, Erschöpfung) sind
          numerische Felder, die nie der/dem Spielenden angezeigt werden, aber den
          Verlauf modulieren.
        </p>
        <pre className="text-xs bg-card border border-border p-4 overflow-x-auto">
{`{
  "id": "scene_03_brief",
  "act": 3,
  "choices": [
    { "id": "annehmen_versteckt", "deltas": { "scham": 0, "geheimnislast": +2 } },
    { "id": "ablehnen", "deltas": { "scham": +3 } },
    { "id": "annehmen_lesen", "deltas": { "geheimnislast": +1, "vertrauen_fremd": -1 } }
  ],
  "carries_item": "ruth_brief"
}`}
        </pre>
      </Section>

      <Section title="Begleitende Web-Plattform mit Lovable">
        <p>
          Lovable wird nicht für die Spiel-Engine selbst eingesetzt, sondern für das
          flankierende Ökosystem rund um das Spiel:
        </p>
        <Bullets
          items={[
            <><strong>Vision: Bildungs-Begleitportal (in Planung):</strong> Geplant ist eine Web-App mit pädagogischem Begleitmaterial, Stundenentwürfen und Quellenverweisen. Dieses Material ist im Prototyp noch nicht verfügbar.</>,
            <><strong>Story-Bibel & Decision-Graph-Viewer</strong> als Werkzeug für das Autor:innen-Team, mit Lovable Cloud als Datenbank.</>,
            <><strong>Geplant: Forschungszugang (in Planung).</strong> Ein Forschungs-Login für eine mögliche künftige Kooperation mit Gedenkstätten ist als Weiterentwicklung vorgesehen. Im Prototyp gibt es keinen Forschungszugang und keine entsprechende Anmeldung.</>,
            <><strong>Diese GDD-Site</strong> selbst — als lebendes Dokument, in Lovable iterativ gepflegt.</>,
          ]}
        />
      </Section>

      <Section title="Einsatz von KI — und seine Grenzen">
        <Bullets
          items={[
            "Lovable AI Gateway für Prototyping von Dialogvarianten und Lokalisierungs­hilfen.",
            "Sprach­synthese ist explizit ausgeschlossen für die Stimme Miras — diese wird von einer realen Schauspielerin eingesprochen.",
            "KI-Bildgenerierung darf für Mood-Boards verwendet werden, niemals für finale Charakter­darstellungen oder historische Bildmotive.",
            "Alle KI-generierten Inhalte werden vor Veröffentlichung historisch und ethisch geprüft.",
          ]}
        />
      </Section>

      <Section title="Build- & Vertriebspipeline">
        <Bullets
          items={[
            "CI/CD über GitHub Actions, Build-Targets: Windows, macOS, Linux.",
            "Vertrieb über Steam, itch.io und direkten Download über die Bildungs­plattform (kostenfreie Schullizenzen).",
            "Lokalisierungs­pipeline mit gettext-kompatiblen .po-Dateien.",
          ]}
        />
      </Section>

      <Callout label="Anti-Pattern">
        Kein Online-Multiplayer. Kein DRM, das Schulen blockiert. Kein Tracking
        von Spielverhalten ohne explizite Einwilligung — schon gar nicht in
        Bildungs­kontexten.
      </Callout>
    </Page>
  ),
});