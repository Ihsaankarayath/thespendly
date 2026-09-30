import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "../components/site-chrome";
import { CATEGORIES, inr, useBudget } from "../lib/budget-store";
import { StatusPill } from "../components/ui-kit";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Spendly - Plan Your Month Before You Spend It" },
      {
        name: "description",
        content:
          "A budget planner built for Bangalore: allocate rent, food and transport up front, track categories, set savings goals, and get AI budget guidance.",
      },
      { property: "og:title", content: "Spendly - Plan Your Month Before You Spend It" },
      {
        property: "og:description",
        content:
          "A budget planner built for Bangalore: allocate rent, food and transport up front, track categories, set savings goals, and get AI budget guidance.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.thespendly.com/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Spendly - Plan Your Month Before You Spend It" },
      {
        name: "twitter:description",
        content:
          "A budget planner built for Bangalore: allocate rent, food and transport up front, track categories, set savings goals, and get AI budget guidance.",
      },
    ],
    links: [{ rel: "canonical", href: "https://www.thespendly.com/" }],
  }),
  component: Index,
});

const chips = ["Budget planner", "Built for Bangalore", "Plan before you spend"];

const questions = [
  "Is ₹12,000 enough for a month?",
  "How much should I spend on food?",
  "Can I afford a bigger place?",
  "How much do I keep aside for transport?",
  "What's left after paying rent?",
];

const features = [
  {
    n: "01",
    to: "/planner",
    title: "Budget Planner",
    body: "Salary, allowances, transfers and side income in - savings target and budget health out.",
  },
  {
    n: "02",
    to: "/expenses",
    title: "Expense Categories",
    body: "Eight categories with sub-categories. Add, edit, delete and search every entry you make.",
  },
  {
    n: "03",
    to: "/dashboard",
    title: "Dashboard",
    body: "Budget, expenses, balance and savings as cards, with category split and weekly spend charts.",
  },
  {
    n: "04",
    to: "/history",
    title: "Monthly History",
    body: "Compare month against month, watch the budget trend, and export a monthly report.",
  },
  {
    n: "05",
    to: "/goals",
    title: "Savings Goals",
    body: "Laptop, phone, trip or emergency fund - target, deadline and a progress bar that actually moves.",
  },
  {
    n: "06",
    to: "/assistant",
    title: "AI Budget Assistant",
    body: "It reads your real numbers and answers with numbers, not generic money advice.",
  },
] as const;

function Index() {
  const { totalIncome, totalExpenses, remaining, status, income, history } = useBudget();

  return (
    <div className="min-h-screen grid-bg">
      <SiteHeader />

      <main>
        <section className="mx-auto max-w-[110rem] px-6 pt-16 pb-20 lg:px-12 lg:pt-24">
          <div className="flex flex-wrap gap-3">
            {chips.map((c) => (
              <span
                key={c}
                className="label-mono inline-flex items-center gap-3 rounded-full border border-border px-5 py-2.5 text-muted-foreground"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {c}
              </span>
            ))}
          </div>

          <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <h1 className="font-display text-[17vw] leading-[0.84] font-bold tracking-[-0.05em] lg:text-[11rem]">
                <span className="sr-only">
                  Spendly - monthly budget planner for Bangalore
                </span>
                <span aria-hidden="true">
                  Spend
                  <br />
                  <span className="text-primary">less.</span>
                </span>
              </h1>
              <p className="mt-10 max-w-2xl font-serif text-2xl leading-[1.35] lg:text-4xl">
                We help you plan a month before you live it - rent, food, transport and
                savings, allocated up front instead of regretted later.
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <Link
                  to="/planner"
                  className="inline-flex items-center gap-3 bg-primary px-8 py-4 font-mono text-xs tracking-[0.14em] text-primary-foreground uppercase transition-opacity hover:opacity-90"
                >
                  Start your budget →
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-3 border border-border px-8 py-4 font-mono text-xs tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:text-primary"
                >
                  View dashboard
                </Link>
              </div>
            </div>

            <div className="border border-border bg-card p-8">
              <div className="flex items-center justify-between">
                <p className="label-mono text-muted-foreground">This month</p>
                <StatusPill label={status.label} tone={status.tone} />
              </div>
              <p className="mt-8 font-display text-6xl font-bold tracking-tight text-primary">
                {inr(remaining)}
              </p>
              <p className="mt-2 font-mono text-xs tracking-widest text-muted-foreground uppercase">
                Remaining balance
              </p>
              <dl className="mt-8 divide-y divide-border border-t border-border">
                {[
                  ["Total income", inr(totalIncome)],
                  ["Total expenses", inr(totalExpenses)],
                  ["Savings target", inr(income.savingsTarget)],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between py-4">
                    <dt className="font-mono text-sm text-muted-foreground">{k}</dt>
                    <dd className="font-display text-lg">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="border-y border-border">
          <div className="mx-auto grid max-w-[110rem] gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Monthly income", inr(totalIncome)],
              ["Total expenses", inr(totalExpenses)],
              ["Remaining", inr(remaining)],
              ["Savings target", inr(income.savingsTarget)],
            ].map(([label, value]) => (
              <div key={label} className="bg-background px-8 py-12">
                <p className="label-mono text-muted-foreground">{label}</p>
                <p className="mt-4 font-display text-4xl font-bold tracking-tight text-primary">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[110rem] px-6 py-24 lg:px-12">
          <p className="label-mono text-primary">The questions</p>
          <h2 className="mt-5 font-display text-4xl font-bold tracking-tighter lg:text-6xl">
            The money questions Spendly answers
          </h2>
          <div className="mt-10 grid gap-14 lg:grid-cols-[1.2fr_1fr]">
            <ul className="divide-y divide-border border-y border-border">
              {questions.map((q) => (
                <li key={q} className="py-6 font-serif text-2xl lg:text-3xl">
                  “{q}”
                </li>
              ))}
            </ul>
            <div className="border border-border bg-card p-8">
              <p className="label-mono text-muted-foreground">Example scenario</p>
              <dl className="mt-8 space-y-4">
                {[
                  ["Monthly Budget", "₹18,000"],
                  ["Rent", "₹8,000"],
                  ["Food", "₹4,000"],
                  ["Transport", "₹1,500"],
                  ["Internet", "₹500"],
                  ["Entertainment", "₹2,000"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4">
                    <dt className="font-mono text-sm text-muted-foreground">{k}</dt>
                    <dd className="font-display text-lg">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 flex items-baseline justify-between border-t border-border pt-6">
                <span className="label-mono text-muted-foreground">Remaining</span>
                <span className="font-display text-3xl font-bold text-primary">₹2,000</span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-[110rem] px-6 py-24 lg:px-12">
            <h2 className="font-display text-5xl font-bold tracking-tighter lg:text-7xl">
              Eight screens. One clear month.
            </h2>
            <div className="mt-16 grid gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <Link
                  key={f.n}
                  to={f.to}
                  className="group bg-background px-8 py-11 transition-colors hover:bg-card"
                >
                  <span className="label-mono text-primary">{f.n}</span>
                  <h3 className="mt-5 font-display text-2xl font-medium tracking-tight">
                    {f.title}
                  </h3>
                  <p className="mt-3 font-serif text-lg leading-relaxed text-muted-foreground">
                    {f.body}
                  </p>
                  <span className="label-mono mt-6 inline-block text-muted-foreground transition-colors group-hover:text-primary">
                    Open →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-[110rem] px-6 py-24 lg:px-12">
            <p className="label-mono text-primary">Categories</p>
            <h2 className="mt-5 font-display text-4xl font-bold tracking-tighter lg:text-6xl">
              Every rupee sorted into eight categories
            </h2>
            <div className="mt-10 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(CATEGORIES).map(([name, subs]) => (
                <Link key={name} to="/expenses" className="bg-background p-8 hover:bg-card">
                  <h3 className="font-display text-xl font-medium">{name}</h3>
                  <p className="mt-3 font-mono text-xs leading-relaxed text-muted-foreground">
                    {subs.join(" · ")}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto grid max-w-[110rem] gap-14 px-6 py-24 lg:grid-cols-2 lg:px-12">
            <div>
              <p className="label-mono text-primary">Monthly history</p>
              <h2 className="mt-5 font-display text-4xl font-bold tracking-tighter lg:text-6xl">
                Watch the trend, not the receipt.
              </h2>
              <div className="mt-10 flex h-48 items-end gap-3">
                {history.map((m) => (
                  <div key={m.month} className="flex flex-1 flex-col items-center gap-3">
                    <div
                      className="w-full bg-primary/70"
                      style={{ height: `${(m.expenses / 18000) * 160}px` }}
                    />
                    <span className="label-mono text-muted-foreground">{m.month.slice(0, 3)}</span>
                  </div>
                ))}
              </div>
              <Link to="/history" className="label-mono mt-8 inline-block text-primary">
                See full history →
              </Link>
            </div>

            <div>
              <p className="label-mono text-primary">AI assistant</p>
              <h2 className="mt-5 font-display text-4xl font-bold tracking-tighter lg:text-6xl">
                It reads your budget, not the internet.
              </h2>
              <div className="mt-10 space-y-7">
                {[
                  ["“I only have ₹3,000 left.”", "Cut restaurants, take the bus - save about ₹1,200."],
                  ["“I want to save ₹50,000 this year.”", "₹4,167 a month. Here's where to trim."],
                  ["“Where am I spending most?”", "38% of this month went to food."],
                ].map(([q, a]) => (
                  <div key={q} className="rule-tick pl-6">
                    <p className="font-serif text-2xl italic">{q}</p>
                    <p className="mt-2 font-mono text-sm text-muted-foreground">{a}</p>
                  </div>
                ))}
              </div>
              <Link to="/assistant" className="label-mono mt-8 inline-block text-primary">
                Ask the assistant →
              </Link>
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-[110rem] px-6 py-28 text-center lg:px-12">
            <h2 className="font-display text-[13vw] leading-[0.85] font-bold tracking-tighter lg:text-[9rem]">
              Plan first
            </h2>
            <Link
              to="/planner"
              className="mt-10 inline-flex items-center gap-3 bg-primary px-8 py-4 font-mono text-xs tracking-[0.14em] text-primary-foreground uppercase transition-opacity hover:opacity-90"
            >
              Create your budget →
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
