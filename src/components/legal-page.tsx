import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "./site-chrome";

export type LegalSection = {
  title: string;
  content: ReactNode;
};

export function LegalPage({
  eyebrow,
  title,
  introduction,
  sections,
}: {
  eyebrow: string;
  title: string;
  introduction: string;
  sections: LegalSection[];
}) {
  return (
    <div className="min-h-screen grid-bg">
      <SiteHeader />
      <main className="public-shell legal-shell mx-auto max-w-5xl px-6 py-16 lg:px-12 lg:py-24">
        <p className="label-mono text-primary">{eyebrow}</p>
        <h1 className="mt-5 max-w-4xl font-display text-5xl font-bold sm:text-6xl lg:text-8xl">
          {title}
        </h1>
        <p className="mt-7 max-w-3xl font-serif text-xl leading-relaxed text-muted-foreground lg:text-2xl">
          {introduction}
        </p>
        <p className="label-mono mt-8 border-l-2 border-primary pl-4 text-muted-foreground">
          Effective 15 September 2026
        </p>

        <div className="mt-16 divide-y divide-border border-y border-border">
          {sections.map((section, index) => (
            <section key={section.title} className="grid gap-5 py-10 md:grid-cols-[4rem_1fr] md:gap-8">
              <p className="label-mono text-primary">{String(index + 1).padStart(2, "0")}</p>
              <div>
                <h2 className="font-display text-2xl font-bold sm:text-3xl">{section.title}</h2>
                <div className="mt-5 space-y-4 font-serif text-lg leading-relaxed text-muted-foreground">
                  {section.content}
                </div>
              </div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}