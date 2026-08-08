import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, Stat, Card, StatusPill } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Spendly" },
      {
        name: "description",
        content:
          "See your monthly budget, total expenses, remaining balance and savings at a glance, with category split, weekly spend and highest/lowest spending insights.",
      },
      { property: "og:title", content: "Dashboard — Spendly" },
      {
        property: "og:description",
        content: "Your student budget at a glance: cards, charts and spending insights.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const WEEKS = ["Week 1", "Week 2", "Week 3", "Week 4"];

function Dashboard() {
  const { totalIncome, totalExpenses, remaining, income, byCategory, status, monthExpenses, currentMonthLabel, peerAverages, splurge } =
    useBudget();
  const peerBy = new Map(peerAverages.map((p) => [p.category, p]));


  const max = Math.max(1, ...byCategory.map((c) => c.amount));
  const weekly = WEEKS.map((w, i) => ({
    week: w,
    amount: monthExpenses
      .filter((e) => {
        const day = Number(e.date.slice(8, 10)) || 1;
        return Math.min(3, Math.floor((day - 1) / 7)) === i;
      })
      .reduce((s, e) => s + e.amount, 0),
  }));
  const weeklyMax = Math.max(1, ...weekly.map((w) => w.amount));
  const sorted = [...byCategory].sort((a, b) => b.amount - a.amount);

  return (
    <PageShell
      eyebrow={`05 — Dashboard · ${currentMonthLabel}`}
      title="The whole month, one screen."
      lede="Cards for the numbers you check daily, charts for the pattern you only notice monthly."
    >
      <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Monthly budget" value={inr(totalIncome)} />
        <Stat label="Total expenses" value={inr(totalExpenses)} />
        <Stat label="Remaining balance" value={inr(remaining)} accent />
        <Stat label="Savings target" value={inr(income.savingsTarget)} />
      </div>

      <div className="mt-6">
        <StatusPill label={status.label} tone={status.tone} />
      </div>

      {splurge.enabled && (
        <section className="mt-10 border border-primary/30 bg-primary/[0.06] px-7 py-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <p className="label-mono text-primary">Splurge budget</p>
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                Money that's meant to be spent — no tracking, no guilt. Use it on whatever you
                want, whenever you want, until it resets.
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-3xl text-primary">
                {splurge.left > 0
                  ? `${inr(splurge.left)} of ${inr(splurge.amount)} left ${splurge.periodLabel}`
                  : `${inr(splurge.amount)} used ${splurge.periodLabel}`}
              </p>
              <p className="mt-2 label-mono text-muted-foreground">{splurge.countdownLabel}</p>
            </div>
          </div>

          <div className="mt-6 h-2 w-full bg-secondary">
            <div
              className="h-full bg-primary/70 transition-[width]"
              style={{ width: `${splurge.used * 100}%` }}
            />
          </div>

          <p className="mt-4 font-mono text-xs text-muted-foreground">
            {splurge.left > 0
              ? `${inr(splurge.spent)} spent · ${splurge.resetsLabel}`
              : `You've used ${splurge.period === "weekly" ? "this week's" : "this month's"} splurge — ${splurge.resetsLabel}`}
          </p>
          <p className="mt-2 font-mono text-xs text-muted-foreground">{splurge.caption}</p>
        </section>
      )}


      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <Card>
          <p className="label-mono text-muted-foreground">Category split</p>
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            Compared with the anonymous average of students who opted in.
          </p>
          <ul className="mt-8 space-y-5">
            {byCategory.map((c) => {
              const peer = peerBy.get(c.name);
              return (
                <li key={c.name}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-sm text-muted-foreground">{c.name}</span>
                    <span className="font-display">{inr(c.amount)}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full bg-secondary">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${(c.amount / max) * 100}%` }}
                    />
                  </div>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    {peer
                      ? `avg. among students: ${inr(peer.average)} · ${
                          c.amount > peer.average
                            ? `${inr(c.amount - peer.average)} above`
                            : `${inr(peer.average - c.amount)} below`
                        } (${peer.students} opted in)`
                      : "avg. among students: not enough data yet"}
                  </p>
                </li>
              );
            })}
            {byCategory.length === 0 && (
              <li className="font-serif text-xl text-muted-foreground">
                No expenses recorded yet.
              </li>
            )}
          </ul>
        </Card>


        <Card>
          <p className="label-mono text-muted-foreground">Weekly expenses</p>
          <div className="mt-10 flex h-56 items-end gap-4">
            {weekly.map((w) => (
              <div key={w.week} className="flex flex-1 flex-col items-center gap-3">
                <span className="font-mono text-xs text-muted-foreground">{inr(w.amount)}</span>
                <div
                  className="w-full bg-primary/70"
                  style={{ height: `${(w.amount / weeklyMax) * 170}px` }}
                />
                <span className="label-mono text-muted-foreground">{w.week}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-10 grid gap-px bg-border sm:grid-cols-3">
        <div className="bg-background px-7 py-9">
          <p className="label-mono text-muted-foreground">Highest spending</p>
          <p className="mt-3 font-display text-2xl">
            {sorted[0] ? `${sorted[0].name} · ${inr(sorted[0].amount)}` : "—"}
          </p>
        </div>
        <div className="bg-background px-7 py-9">
          <p className="label-mono text-muted-foreground">Lowest spending</p>
          <p className="mt-3 font-display text-2xl">
            {sorted.length ? `${sorted[sorted.length - 1].name} · ${inr(sorted[sorted.length - 1].amount)}` : "—"}
          </p>
        </div>
        <div className="bg-background px-7 py-9">
          <p className="label-mono text-muted-foreground">Next step</p>
          <Link to="/assistant" className="mt-3 block font-display text-2xl text-primary">
            Ask the AI assistant →
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
