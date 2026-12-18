import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useAuth } from "../lib/auth";
import { useBudget } from "../lib/budget-store";
import { ThemeButton } from "../components/appearance";
import { LandingChart } from "../components/landing-chart";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Spendly. Know what's left." },
      {
        name: "description",
        content:
          "A calmer way to plan your month, from rent to savings.",
      },
      { property: "og:title", content: "Spendly. Know what's left." },
      {
        property: "og:description",
        content: "A calmer way to plan your month, from rent to savings.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://thespendly.com" },
      { property: "og:image", content: "https://thespendly.com/og-spendly-v2.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Spendly: what's left after paying rent" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Spendly. Know what's left." },
      {
        name: "twitter:description",
        content: "A calmer way to plan your month, from rent to savings.",
      },
      { name: "twitter:image", content: "https://thespendly.com/og-spendly-v2.png" },
    ],
    links: [{ rel: "canonical", href: "https://www.thespendly.com/" }],
  }),
  component: Index,
});

function Index() {
  const { user } = useAuth();
  const { startDemo } = useBudget();

  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <main className="landing-shell mx-auto flex min-h-screen max-w-[430px] flex-col border-x border-border px-5 py-5">
      <header className="flex items-center justify-between">
        <span className="font-display text-xl font-bold tracking-tight">
          Spendly<span className="text-primary">.</span>
        </span>
        <div className="flex items-center gap-2">
          <ThemeButton />
          <Link
            to="/auth"
            className="rounded-full border border-border px-4 py-2 font-mono text-xs text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            Sign in
          </Link>
        </div>
      </header>

      <section className="landing-copy mt-[9vh]">
        <h1 className="landing-headline font-display text-[3.35rem] leading-[1.02] font-bold tracking-[-0.045em]">
          What remains
          <br />
          after <span className="text-primary">rent.</span>
        </h1>
        <p className="mt-5 font-display text-[15px] leading-relaxed text-muted-foreground">
          Your month, planned with quiet clarity.
          <br />
          See what remains until payday.
        </p>
      </section>

      <LandingChart />

      <div className="landing-actions mt-auto space-y-3 pt-3 pb-5">
        <Link
          to="/start"
          className="block rounded-full bg-primary px-5 py-4 text-center font-display text-[15px] font-bold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Start my budget
        </Link>
        <Link
          to="/dashboard"
          onClick={startDemo}
          className="block rounded-full border border-border px-5 py-4 text-center font-display text-[15px] font-bold text-foreground transition-colors hover:border-primary"
        >
          Explore a sample budget
        </Link>
      </div>
    </main>
  );
}
