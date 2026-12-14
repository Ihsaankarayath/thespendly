import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, StatusPill } from "../components/ui-kit";
import { CategoryDonut } from "../components/category-donut";
import { CategoryIcon } from "../components/app-icons";
import { ThemeButton } from "../components/appearance";
import { inr, useBudget } from "../lib/budget-store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Home - Spendly" },
      { name: "description", content: "See this month's category spending, what remains after planned spending, your savings goal and recent expenses." },
      { property: "og:title", content: "Home - Spendly" },
      { property: "og:description", content: "Your real monthly budget, forecast and recent expenses in one calm view." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const {
    totalIncome,
    totalExpenses,
    remaining,
    income,
    monthExpenses,
    currentMonthLabel,
    profile,
    mode,
    splurge,
    nextBill,
    status,
    restaurantPlan: savedRestaurantPlan,
    saveRestaurantPlan,
  } = useBudget();
  const [restaurantDraft, setRestaurantDraft] = useState(savedRestaurantPlan);

  useEffect(() => {
    setRestaurantDraft(savedRestaurantPlan);
  }, [savedRestaurantPlan]);

  const upcoming = (mode === "demo" ? 2650 : nextBill) + restaurantDraft;
  const leftAfterPlanned = totalIncome - totalExpenses - upcoming;
  const savingsGoal = income.savingsTarget;
  const recent = [...monthExpenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const name = mode === "account" ? profile.name.trim().split(/\s+/)[0] || "Guest" : "Guest";

  return (
    <PageShell eyebrow="Home" title={`Hello, ${name}`}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="font-display text-[13px] text-muted-foreground">{currentMonthLabel}</p>
        <ThemeButton />
      </div>

      <section className="mb-3.5 rounded-[22px] border border-border bg-card px-0 py-1.5">
        <CategoryDonut items={monthExpenses} />
      </section>

      {totalIncome > 0 ? (
        <section className="mb-3.5 rounded-[22px] border border-border bg-card p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="font-display text-[13px] text-muted-foreground">Left after planned spending</p>
            <StatusPill label={leftAfterPlanned < 0 ? "Overspending" : status.label} tone={leftAfterPlanned < 0 ? "bad" : status.tone} />
          </div>
          <p className={`my-1 font-display text-[44px] font-bold tracking-[-0.04em] ${leftAfterPlanned < 0 ? "text-destructive" : "text-primary"}`}>
            {leftAfterPlanned < 0 ? "-" : ""}{inr(Math.abs(leftAfterPlanned))}
          </p>
          {savingsGoal > 0 && (
            <p className={`font-display text-[13px] ${leftAfterPlanned < savingsGoal ? "text-destructive" : "text-muted-foreground"}`}>
              {leftAfterPlanned >= savingsGoal
                ? `You're on track for your ${inr(savingsGoal)} savings goal`
                : `${inr(savingsGoal - leftAfterPlanned)} short of your ${inr(savingsGoal)} savings goal`}
            </p>
          )}
          <div className="mt-2.5">
            {[
              ["Income this month", totalIncome],
              ["Spent so far", totalExpenses],
              ["Upcoming spending", upcoming],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between border-t border-border py-2.5 font-display text-sm">
                <span className="text-muted-foreground">{label}</span>
                <strong>{inr(Number(value))}</strong>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <p className="font-display text-sm font-semibold">What if I eat out less?</p>
            <div className="mt-2 flex items-center justify-between gap-3 font-display text-[13px]">
              <span className="text-muted-foreground">Planned restaurant spending</span>
              <strong>{inr(restaurantDraft)}</strong>
            </div>
            <input
              aria-label="Planned restaurant spending"
              type="range"
              min="250"
              max="1400"
              step="50"
              value={restaurantDraft}
              onChange={(event) => setRestaurantDraft(Number(event.target.value))}
              className="mt-3 w-full accent-primary"
            />
            {restaurantDraft !== savedRestaurantPlan ? (
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => void saveRestaurantPlan(restaurantDraft)} className="rounded-full bg-primary px-4 py-2 font-display text-xs font-semibold text-primary-foreground">Save to plan</button>
                <button type="button" onClick={() => setRestaurantDraft(savedRestaurantPlan)} className="rounded-full border border-border px-4 py-2 font-display text-xs text-muted-foreground">Cancel</button>
              </div>
            ) : (
              <p className="mt-2 font-mono text-[11px] text-muted-foreground">Preview only until you save.</p>
            )}
          </div>
        </section>
      ) : (
        <section className="mb-3.5 rounded-[22px] border border-border bg-card p-4">
          <h2 className="font-display text-lg font-semibold">Plan the rest of your month</h2>
          <p className="mt-1.5 font-display text-[13px] leading-relaxed text-muted-foreground">Add your income and next bill to see what you'll have left.</p>
          <Link to="/start" className="mt-3 block rounded-full border border-border px-4 py-3 text-center font-display text-sm font-semibold text-foreground">Set up my budget</Link>
        </section>
      )}

      <section className="mb-3.5 grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border border-border bg-border">
        <div className="bg-card p-4"><p className="label-mono text-muted-foreground">Remaining</p><p className={`mt-2 font-display text-xl font-bold ${remaining < 0 ? "text-destructive" : "text-primary"}`}>{inr(remaining)}</p></div>
        <div className="bg-card p-4"><p className="label-mono text-muted-foreground">Savings target</p><p className="mt-2 font-display text-xl font-bold">{inr(savingsGoal)}</p></div>
      </section>

      {splurge.enabled && (
        <section className="mb-3.5 rounded-[22px] border border-primary/30 bg-primary/[0.06] p-4">
          <div className="flex items-start justify-between gap-4">
            <div><p className="label-mono text-primary">Splurge budget</p><p className="mt-2 font-display text-xs leading-relaxed text-muted-foreground">Money meant to be enjoyed, without guilt.</p></div>
            <p className="shrink-0 font-display text-lg font-bold text-primary">{inr(splurge.left)} left</p>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: `${splurge.used * 100}%` }} /></div>
          <p className="mt-3 font-mono text-[11px] text-muted-foreground">{inr(splurge.spent)} spent · {splurge.countdownLabel.toLowerCase()} · {splurge.resetsLabel}</p>
        </section>
      )}

      <section className="rounded-[22px] border border-border bg-card p-4">
        <div className="mb-1 flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-semibold">Recent expenses</h2>
          <Link to="/voice" className="rounded-full border border-border px-3 py-1.5 font-display text-xs font-semibold text-primary">+ Expense</Link>
        </div>
        {recent.length === 0 ? (
          <div className="py-8 text-center">
            <AppEmptyIcon />
            <p className="mt-3 font-display text-sm font-semibold">Start with your first expense.</p>
            <p className="mx-auto mt-1.5 max-w-[280px] font-display text-xs leading-relaxed text-muted-foreground">Add something you spent today and watch your spending take shape.</p>
            <Link to="/voice" className="mt-4 inline-block rounded-full bg-primary px-5 py-3 font-display text-sm font-semibold text-primary-foreground">Add an expense</Link>
          </div>
        ) : (
          recent.map((expense) => (
            <div key={expense.id} className="flex items-center gap-3 border-t border-border py-3 first:border-0">
              <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl bg-background"><CategoryIcon category={expense.category} /></span>
              <div className="min-w-0 flex-1"><p className="truncate font-display text-sm font-semibold">{expense.name}</p><p className="truncate font-display text-xs text-muted-foreground">{expense.date} · {expense.category}</p></div>
              <span className="shrink-0 font-display text-sm font-semibold text-destructive">-{inr(expense.amount)}</span>
            </div>
          ))
        )}
        {recent.length > 0 && <Link to="/expenses" className="mt-2 block border-t border-border pt-3 text-center font-display text-xs font-semibold text-primary">View all expenses</Link>}
      </section>
    </PageShell>
  );
}

function AppEmptyIcon() {
  return <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-secondary text-muted-foreground"><CategoryIcon category="Bills" className="h-8 w-8" /></div>;
}
