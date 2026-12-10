import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "No Safe Ground — Ein Serious Game über Erinnerung" },
      { name: "description", content: "Game Design Document für ein narratives Serious Game über Verfolgung im Nationalsozialismus und Wiedergutmachung." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="relative">
      <section className="mx-auto max-w-3xl px-6 pt-24 pb-16 md:pt-36">
        <p className="text-xs uppercase tracking-[0.4em] text-accent mb-6">
          Game Design Document · Bildungskontext
        </p>
        <h1 className="text-5xl md:text-7xl leading-[1.05] text-balance mb-8">
          No Safe Ground
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed text-balance max-w-2xl">
          Ein narratives Serious Game über das Leben unter ständiger Bedrohung im
          Nationalsozialismus, das Überleben gegen jede Wahrscheinlichkeit und das
          unauflösbare Erbe der sogenannten <em>Wiedergutmachung</em>.
        </p>
        <div className="mt-12 flex flex-wrap gap-4">
          <Link
            to="/vision"
            className="group inline-flex items-center gap-2 border border-accent text-accent-foreground bg-accent px-5 py-3 text-sm uppercase tracking-[0.2em] hover:bg-accent/90 transition"
          >
            Dokument lesen
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
          <Link
            to="/szenen"
            className="inline-flex items-center gap-2 border border-border px-5 py-3 text-sm uppercase tracking-[0.2em] hover:bg-card transition"
          >
            Szenen ansehen
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-6 pb-24">
        <div className="divider-rule mb-12" />
        <div className="grid md:grid-cols-3 gap-8 text-sm">
          <Stat label="Genre" value="Narrative Drama" />
          <Stat label="Plattform" value="PC · Single-Player" />
          <Stat label="Zielgruppe" value="16+ · Bildung" />
        </div>

        <div className="mt-20 space-y-6">
          <h2 className="text-2xl">Ein Spiel ohne Sieg</h2>
          <p className="text-muted-foreground leading-relaxed">
            <em>No Safe Ground</em> verzichtet bewusst auf Punkte, Belohnungen und
            „richtige" Lösungen. Stattdessen entsteht Bedeutung aus Entscheidungen,
            deren Folgen erst Jahre später sichtbar werden — und aus dem Schweigen
            zwischen den Worten. Das Spiel endet nicht mit dem Krieg, sondern führt
            in ein fiktives Interview in der Gegenwart, das die Grenzen materieller
            Entschädigung kritisch befragt.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Dieses Dokument ist das vollständige Game Design Document — von der
            Vision über fünf Akte bis zur technischen Umsetzung mit Lovable und
            Lovable AI.
            {" "}
            {"Dieses Spiel ist ein studentischer Prototyp aus einem Seminar der Universität Koblenz (2026). Einige beschriebene Funktionen sind als Vision für eine Weiterentwicklung gedacht."}
          </p>
        </div>

        <div className="mt-16 grid sm:grid-cols-2 gap-3">
          <DocLink to="/konzept" title="Spielkonzept" />
          <DocLink to="/story" title="Story-Struktur" />
          <DocLink to="/mechaniken" title="Gameplay-Mechaniken" />
          <DocLink to="/szenen" title="Beispielszenen" />
          <DocLink to="/nachkrieg" title="Nachkrieg & Interview" />
          <DocLink to="/ethik" title="Ethische Leitlinien" />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-l border-border pl-4">
      <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-1">{label}</p>
      <p className="text-foreground">{value}</p>
    </div>
  );
}

function DocLink({ to, title }: { to: string; title: string }) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between border border-border bg-card/40 px-4 py-3 hover:border-accent transition"
    >
      <span className="text-sm">{title}</span>
      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-accent transition" />
    </Link>
  );
}
