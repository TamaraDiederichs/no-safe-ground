import { ReactNode } from "react";

export function Page({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      <p className="text-xs uppercase tracking-[0.3em] text-accent mb-4">{eyebrow}</p>
      <h1 className="text-4xl md:text-5xl text-balance mb-6">{title}</h1>
      {intro && (
        <p className="text-lg text-muted-foreground leading-relaxed mb-10 text-balance">
          {intro}
        </p>
      )}
      <div className="divider-rule mb-10" />
      <div className="prose-ngs space-y-6">{children}</div>
    </article>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 pt-6">
      <h2 className="text-2xl mt-2">{title}</h2>
      {children}
    </section>
  );
}

export function Quote({ children, source }: { children: ReactNode; source?: string }) {
  return (
    <blockquote className="border-l-2 border-accent pl-4 italic text-muted-foreground my-6">
      <p>{children}</p>
      {source && <footer className="not-italic text-xs mt-2 text-muted-foreground/70">— {source}</footer>}
    </blockquote>
  );
}

export function Callout({ children, label = "Hinweis" }: { children: ReactNode; label?: string }) {
  return (
    <aside className="rounded-sm border border-border/80 bg-card/60 p-5 my-6">
      <p className="text-[10px] uppercase tracking-[0.25em] text-accent mb-2">{label}</p>
      <div className="text-sm text-foreground/90">{children}</div>
    </aside>
  );
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2 list-none pl-0">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span className="text-accent mt-2 inline-block h-1 w-3 bg-accent shrink-0" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}