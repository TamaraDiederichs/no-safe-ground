import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { CHAPTERS, REFLECTION_QUESTIONS, loadDecisions, loadFlags, type Decision } from "@/lib/chapters";
import { MEMORY_CATALOG, loadCollected, CATEGORY_LABEL } from "@/lib/memory-archive";

export const Route = createFileRoute("/reflexion")({
  component: Reflection,
  head: () => ({
    meta: [
      { title: "Reflexion — No Safe Ground" },
      { name: "description", content: "Reflexionsmodus: Zeitleiste, historischer Kontext, offene Fragen." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

type Section = "intro" | "timeline" | "context" | "memories" | "questions" | "close";
const SECTIONS: { id: Section; label: string }[] = [
  { id: "intro", label: "Beginn" },
  { id: "timeline", label: "Deine Zeitleiste" },
  { id: "context", label: "Historischer Kontext" },
  { id: "memories", label: "Erinnerungsstücke" },
  { id: "questions", label: "Offene Fragen" },
  { id: "close", label: "Ausklang" },
];

function Reflection() {
  const [section, setSection] = useState<Section>("intro");
  const decisions = useMemo<Decision[]>(() => loadDecisions(), []);
  const flags = useMemo(() => loadFlags(), []);
  const collected = useMemo(() => loadCollected(), []);
  useSoftAmbient();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b0a08] via-[#100d0a] to-[#080706] text-amber-50">
      <div className="max-w-3xl mx-auto px-6 py-14">
        <header className="mb-8">
          <div className="text-[10px] uppercase tracking-[0.5em] text-amber-200/60">Reflexionsmodus</div>
          <h1 className="font-serif text-4xl md:text-5xl mt-2">Was bleibt bei dir</h1>
          <p className="mt-3 max-w-2xl text-amber-100/75 italic font-serif">
            Kein Ergebnis, keine Bewertung. Eine Einladung, zurückzublicken — auf das, was du gewählt hast, und darauf, was das mit realer Geschichte verbindet.
          </p>
        </header>

        <nav className="flex flex-wrap gap-2 mb-10 border-y border-amber-100/10 py-3">
          {SECTIONS.map((s) => (
            <button key={s.id} onClick={() => setSection(s.id)}
              className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.3em] transition ${
                section === s.id ? "bg-amber-100/10 text-amber-50 border-b border-amber-200/60" : "text-amber-100/50 hover:text-amber-100"
              }`}>{s.label}</button>
          ))}
        </nav>

        {section === "intro" && <IntroSection />}
        {section === "timeline" && <TimelineSection decisions={decisions} flags={flags} />}
        {section === "context" && <ContextSection />}
        {section === "memories" && <MemoriesSection collected={collected} />}
        {section === "questions" && <QuestionsSection />}
        {section === "close" && <CloseSection />}

        <footer className="mt-16 flex flex-wrap gap-6 border-t border-amber-100/10 pt-8 text-[11px] uppercase tracking-[0.3em]">
          <Link to="/kapitel" className="text-amber-100/70 hover:text-amber-50">← Kapitel</Link>
          <Link to="/erinnerungen" className="text-amber-100/70 hover:text-amber-50">Erinnerungsarchiv</Link>
          <Link to="/epilog" className="text-amber-100/70 hover:text-amber-50">Epilog</Link>
          <Link to="/" className="text-amber-100/70 hover:text-amber-50">Startseite</Link>
        </footer>
      </div>
    </div>
  );
}

function IntroSection() {
  return (
    <section className="space-y-6 animate-fade-in">
      <p className="font-serif text-lg leading-relaxed text-amber-50/95">
        Du hast eine fiktive Geschichte durchlebt, die von realen Erfahrungen inspiriert ist. Viele Menschen standen vor Entscheidungen, für die es keine richtige Antwort gab — nur unterschiedliche Konsequenzen.
      </p>
      <p className="font-serif italic text-base leading-relaxed text-amber-100/80">
        In diesem Modus gibt es keinen Timer und keine Punkte. Nimm dir so viel Zeit, wie du brauchst.
      </p>
    </section>
  );
}

function TimelineSection({ decisions, flags }: { decisions: Decision[]; flags: Record<string, string | boolean | number> }) {
  if (decisions.length === 0) {
    return (
      <div className="p-6 border border-amber-100/15 bg-amber-50/[0.03] animate-fade-in">
        <p className="italic text-amber-100/80">Noch keine Kapitel-Entscheidungen aufgezeichnet. Beginne deine Reise unter <Link to="/kapitel" className="underline underline-offset-4">Kapitel</Link>.</p>
      </div>
    );
  }
  return (
    <section className="animate-fade-in">
      <div className="mb-6 text-sm text-amber-100/70">
        {decisions.length} Entscheidungen · {new Set(decisions.map((d) => d.chapterId)).size} Kapitel berührt
      </div>
      <ol className="relative border-l border-amber-200/25 pl-6 space-y-8">
        {decisions.map((d, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[29px] top-2 w-3 h-3 rounded-full bg-amber-200/70 shadow-[0_0_0_4px_rgba(30,20,10,1)]" />
            <div className="text-[10px] uppercase tracking-[0.35em] text-amber-200/70">Kapitel {d.chapterNumber} · {d.chapterTitle}</div>
            <div className="font-serif text-lg mt-1">{d.choiceLabel}</div>
            <p className="font-serif italic text-sm text-amber-100/80 mt-2 leading-relaxed">{d.reflection}</p>
          </li>
        ))}
      </ol>
      <div className="mt-10 p-4 border border-amber-100/15 bg-black/30">
        <div className="text-[10px] uppercase tracking-[0.35em] text-amber-200/70 mb-2">Beziehungen</div>
        <ul className="text-sm text-amber-100/85 space-y-1">
          <li>Bindung zu Dawid: {bondLabel(Number(flags.bond_dawid ?? 0))}</li>
          <li>Bindung zur Mutter: {bondLabel(Number(flags.bond_mutter ?? 0))}</li>
          <li>Bindung zu Marta: {bondLabel(Number(flags.bond_marta ?? 0))}</li>
          <li>Bindung zum Vater: {bondLabel(Number(flags.bond_vater ?? 0))}</li>
        </ul>
        <p className="text-[11px] text-amber-100/50 mt-3 italic">
          Beziehungen sind keine Punktzahlen. Sie beschreiben nur, wie oft du in dieser Reise nah warst.
        </p>
      </div>
    </section>
  );
}

function bondLabel(n: number) {
  if (n <= 0) return "wenig gemeinsame Zeit";
  if (n === 2) return "gemeinsame Momente";
  if (n >= 3) return "nahe verbunden";
  return "berührt";
}

function ContextSection() {
  return (
    <section className="animate-fade-in space-y-8">
      {CHAPTERS.map((c) => (
        <article key={c.id} className="p-5 border border-amber-100/15 bg-amber-50/[0.03]">
          <div className="text-[10px] uppercase tracking-[0.35em] text-amber-200/70">Kapitel {c.number} · {c.year}</div>
          <h3 className="font-serif text-xl mt-1">{c.title}</h3>
          <p className="mt-3 text-sm leading-relaxed text-amber-100/85">{c.historicalContext}</p>
        </article>
      ))}
    </section>
  );
}

function MemoriesSection({ collected }: { collected: Set<string> }) {
  const items = MEMORY_CATALOG;
  return (
    <section className="animate-fade-in">
      <p className="mb-5 text-amber-100/75 italic font-serif">Erinnerungsstücke, die deine Reise begleitet haben — bewahrt oder verloren.</p>
      <ol className="relative border-l border-amber-200/25 pl-6 space-y-6">
        {items.map((m) => {
          const has = collected.has(m.id);
          return (
            <li key={m.id} className="relative">
              <span className={`absolute -left-[29px] top-2 w-3 h-3 rounded-full shadow-[0_0_0_4px_rgba(30,20,10,1)] ${has ? "bg-amber-200/80" : "bg-amber-100/15"}`} />
              <div className="text-[10px] uppercase tracking-[0.35em] text-amber-200/70">
                {CATEGORY_LABEL[m.category]}{m.year ? ` · ${m.year}` : ""} · {m.akt.toUpperCase()}
              </div>
              <div className="font-serif text-base mt-1">{has ? m.title : "Nicht bewahrt"}</div>
              <p className="text-sm italic text-amber-100/80 mt-1">{has ? m.short : "Diese Erinnerung ist in deiner Reise nicht erschienen."}</p>
            </li>
          );
        })}
      </ol>
      <div className="mt-6 text-[11px] uppercase tracking-[0.3em]">
        <Link to="/erinnerungen" className="text-amber-200/80 hover:text-amber-100">Ins vollständige Archiv →</Link>
      </div>
    </section>
  );
}

function QuestionsSection() {
  return (
    <section className="animate-fade-in space-y-4">
      <p className="italic font-serif text-amber-100/80">Diese Fragen brauchen keine Antworten. Sie sind eine Einladung.</p>
      <ol className="space-y-4">
        {REFLECTION_QUESTIONS.map((q, i) => (
          <li key={i} className="p-4 border border-amber-100/15 bg-amber-50/[0.03]">
            <div className="text-[10px] uppercase tracking-[0.3em] text-amber-200/60 mb-2">Frage {i + 1}</div>
            <p className="font-serif text-lg text-amber-50/95">{q}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function CloseSection() {
  return (
    <section className="animate-fade-in space-y-6 text-center py-8">
      <p className="font-serif text-lg leading-relaxed text-amber-50/95 max-w-xl mx-auto">
        Diese Geschichte ist fiktiv. Sie ist inspiriert von historischen Erfahrungen. Viele Menschen standen vor unmöglichen Entscheidungen; ihre Erfahrungen waren so unterschiedlich wie sie selbst.
      </p>
      <p className="font-serif italic text-base text-amber-100/80 max-w-xl mx-auto">
        Erinnerung ist keine Vergangenheit. Sie ist eine Aufgabe der Gegenwart.
      </p>
      <div className="pt-6 flex flex-wrap gap-4 justify-center text-[11px] uppercase tracking-[0.3em]">
        <Link to="/erinnerungen" className="text-amber-100/80 hover:text-amber-50">Erinnerungsarchiv →</Link>
        <Link to="/kapitel" className="text-amber-100/70 hover:text-amber-50">Kapitel erneut lesen</Link>
        <Link to="/" className="text-amber-100/70 hover:text-amber-50">Startseite</Link>
      </div>
    </section>
  );
}

function useSoftAmbient() {
  const ctxRef = useRef<AudioContext | null>(null);
  useEffect(() => {
    let stopped = false;
    let onGesture: (() => void) | null = null;
    const start = () => {
      if (stopped || ctxRef.current) return;
      try {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctor(); ctxRef.current = ctx;
        const master = ctx.createGain(); master.gain.value = 0.05; master.connect(ctx.destination);
        [220, 277, 329].forEach((f, i) => {
          const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
          const g = ctx.createGain(); g.gain.value = 0.0001;
          g.gain.exponentialRampToValueAtTime(0.35 - i * 0.08, ctx.currentTime + 4);
          o.connect(g).connect(master); o.start();
        });
      } catch { /* */ }
    };
    onGesture = () => { start(); if (onGesture) { window.removeEventListener("pointerdown", onGesture); window.removeEventListener("keydown", onGesture); } };
    window.addEventListener("pointerdown", onGesture, { once: true });
    window.addEventListener("keydown", onGesture, { once: true });
    return () => {
      stopped = true;
      if (onGesture) { window.removeEventListener("pointerdown", onGesture); window.removeEventListener("keydown", onGesture); }
      try { ctxRef.current?.close(); } catch { /* */ }
      ctxRef.current = null;
    };
  }, []);
}
