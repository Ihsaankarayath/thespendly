import { parseMoneyInput, moneyPercent } from "@/lib/money";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, Card, Field, StatusPill, ActionButton } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "Budget Planner - Spendly" },
      {
        name: "description",
        content:
          "Enter your salary, allowances, transfers and side income, set a savings target, and see your remaining balance and budget health instantly.",
      },
      { property: "og:title", content: "Budget Planner - Spendly" },
      {
        property: "og:description",
        content: "Plan your monthly budget and see your budget health instantly.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Planner,
});

function Planner() {
  const { income, setIncome, totalIncome, totalExpenses, remaining, status, currentMonthLabel } =
    useBudget();
  const set = (key: keyof typeof income) => (v: string) =>
    setIncome({ ...income, [key]: parseMoneyInput(v) ?? 0 });

  const savingsPct = totalIncome ? Math.max(0, moneyPercent(remaining, totalIncome)) : 0;

  return (
    <PageShell
      eyebrow={`01 - Budget Planner · ${currentMonthLabel}`}
      title="Build the month."
      lede="Put every rupee coming in on the table, set what you want to keep, and Spendly tells you where you stand before the month starts spending you."
    >
      <div className="secondary-grid grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <p className="label-mono text-muted-foreground">Money coming in</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <Field label="Monthly allowance" value={income.allowance} onChange={set("allowance")} min={0} />
            <Field label="Other income" value={income.scholarship} onChange={set("scholarship")} min={0} />
            <Field label="From parents" value={income.parents} onChange={set("parents")} min={0} />
            <Field label="Part-time income" value={income.partTime} onChange={set("partTime")} min={0} />
            <Field
              label="Monthly savings target"
              value={income.savingsTarget}
              onChange={set("savingsTarget")}
              min={0}
            />
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/expenses">
              <ActionButton>Add expenses →</ActionButton>
            </Link>
            <Link to="/dashboard">
              <ActionButton variant="ghost">See dashboard</ActionButton>
            </Link>
          </div>
        </Card>

        <div className="space-y-px bg-border">
          <div className="bg-background px-7 py-9">
            <p className="label-mono text-muted-foreground">Total income</p>
            <p className="mt-3 font-display text-4xl font-bold">{inr(totalIncome)}</p>
          </div>
          <div className="bg-background px-7 py-9">
            <p className="label-mono text-muted-foreground">Planned expenses</p>
            <p className="mt-3 font-display text-4xl font-bold">{inr(totalExpenses)}</p>
          </div>
          <div className="bg-background px-7 py-9">
            <p className="label-mono text-muted-foreground">Remaining balance</p>
            <p className={`mt-3 font-display text-5xl font-bold ${remaining < 0 ? "text-destructive" : "text-primary"}`}>{inr(remaining)}</p>
            <div className="mt-6 h-1.5 w-full bg-secondary">
              <div
                className="h-full bg-primary"
                style={{ width: `${Math.min(100, savingsPct)}%` }}
              />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <StatusPill label={status.label} tone={status.tone} />
              <span className="font-mono text-xs text-muted-foreground">
                {savingsPct.toFixed(0)}% of income unspent
              </span>
            </div>
          </div>
          <div className="bg-background px-7 py-9">
            <p className="label-mono text-muted-foreground">Savings target gap</p>
            <p className="mt-3 font-display text-3xl font-bold">
              {remaining >= income.savingsTarget
                ? "On track"
                : `${inr(income.savingsTarget - remaining)} short`}
            </p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
