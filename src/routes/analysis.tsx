import { moneyInput, parseMoneyInput, sanitizeMoneyInput, moneyPercent, moneyAtLeastPercent } from "@/lib/money";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { PageShell, ActionButton } from "../components/ui-kit";
import { CategoryDonut } from "../components/category-donut";
import { CategoryIcon, categoryColor } from "../components/app-icons";
import { CATEGORIES, inr, useBudget } from "../lib/budget-store";
import { monthLabel, shiftMonthKey } from "../lib/statement";
import { shiftDay } from "../lib/expense-days";

const searchSchema = z.object({
  period: z.string().default("Month").catch("Month"),
  month: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export const Route = createFileRoute("/analysis")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Spending Analysis - Spendly" },
      { name: "description", content: "Review spending by week, month, year or custom dates, set category targets, and compare weekly and peer trends." },
      { property: "og:title", content: "Spending Analysis - Spendly" },
      { property: "og:description", content: "Category charts, monthly targets, weekly bars and anonymous peer comparisons." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Analysis,
});

const PERIODS = ["Week", "Month", "Year", "Custom"];
const WEEKS = ["Week 1", "Week 2", "Week 3", "Week 4"];

function Analysis() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const {
    expenses,
    monthExpenses,
    currentMonthKey,
    todayKey,
    categoryTargets,
    setCategoryTarget,
    peerAverages,
    mode,
  } = useBudget();
  const period = PERIODS.includes(search.period) ? search.period : "Month";
  const selectedMonth = /^\d{4}-\d{2}$/.test(search.month ?? "") ? search.month! : currentMonthKey;
  const [editingTargets, setEditingTargets] = useState(false);
  const [targetDraft, setTargetDraft] = useState<Record<string, string>>({});
  const [savingTargets, setSavingTargets] = useState(false);
  const monthTargets = categoryTargets[selectedMonth] ?? {};

  useEffect(() => {
    const draft: Record<string, string> = {};
    for (const category of Object.keys(CATEGORIES)) draft[category] = monthTargets[category] ? moneyInput(monthTargets[category]) : "";
    setTargetDraft(draft);
  }, [selectedMonth, mode, categoryTargets]);

  const filtered = useMemo(() => expenses.filter((expense) => {
    if (period === "Week") return expense.date <= todayKey && expense.date >= shiftDay(todayKey, -6);
    if (period === "Year") return expense.date.startsWith(selectedMonth.slice(0, 4));
    if (period === "Custom") {
      const from = search.from ?? `${selectedMonth}-01`;
      const to = search.to ?? todayKey;
      return expense.date >= from && expense.date <= to;
    }
    return expense.date.startsWith(selectedMonth);
  }), [expenses, period, selectedMonth, search.from, search.to, todayKey]);

  const selectedMonthExpenses = useMemo(() => expenses.filter((expense) => expense.date.startsWith(selectedMonth)), [expenses, selectedMonth]);
  const groups = useMemo(() => {
    const totals = new Map<string, number>();
    for (const expense of filtered) totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amount);
    return [...totals.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
  }, [filtered]);
  const total = filtered.reduce((sum, expense) => sum + expense.amount, 0);
  const max = Math.max(1, ...groups.map((group) => group.amount));
  const peerBy = new Map(peerAverages.map((peer) => [peer.category, peer]));
  const showPeers = period === "Month" && selectedMonth === currentMonthKey;
  const weekly = WEEKS.map((week, index) => ({
    week,
    amount: selectedMonthExpenses.filter((expense) => Math.min(3, Math.floor((Number(expense.date.slice(8, 10)) - 1) / 7)) === index).reduce((sum, expense) => sum + expense.amount, 0),
  }));
  const weeklyMax = Math.max(1, ...weekly.map((week) => week.amount));

  const setPeriod = (value: string) => void navigate({ search: (previous) => ({ ...previous, period: value }) });
  const setMonth = (value: string) => void navigate({ search: (previous) => ({ ...previous, month: value }) });

  const saveTargets = async () => {
    setSavingTargets(true);
    let success = true;
    for (const category of Object.keys(CATEGORIES)) {
      const amount = parseMoneyInput(targetDraft[category] ?? "") ?? 0;
      const previous = monthTargets[category] ?? 0;
      if (amount !== previous && !(await setCategoryTarget(selectedMonth, category, Math.max(0, amount)))) success = false;
    }
    setSavingTargets(false);
    if (success) setEditingTargets(false);
  };

  return (
    <PageShell eyebrow="Your spending" title="Analysis">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-display text-[13px] text-muted-foreground">Limits, patterns and comparisons</p>
        <button type="button" onClick={() => setEditingTargets((value) => !value)} className="rounded-full border border-primary px-4 py-2 font-display text-xs font-semibold text-primary">{editingTargets ? "Close" : "Set targets"}</button>
      </div>

      <div className="mb-3 flex rounded-full bg-card p-1">
        {PERIODS.map((item) => <button key={item} type="button" onClick={() => setPeriod(item)} className={`flex-1 rounded-full px-2 py-2.5 font-display text-[13px] font-semibold ${period === item ? "bg-secondary text-foreground" : "text-muted-foreground"}`}>{item}</button>)}
      </div>

      {period === "Custom" && (
        <div className="mb-3 grid grid-cols-2 gap-3 rounded-[22px] border border-border bg-card p-4">
          <label className="font-display text-xs text-muted-foreground">From<input type="date" aria-label="Custom from date" value={search.from ?? `${selectedMonth}-01`} onChange={(event) => void navigate({ search: (previous) => ({ ...previous, from: event.target.value }) })} className="mt-2 w-full rounded-xl border border-border bg-background p-2.5 text-foreground" /></label>
          <label className="font-display text-xs text-muted-foreground">To<input type="date" aria-label="Custom to date" value={search.to ?? todayKey} onChange={(event) => void navigate({ search: (previous) => ({ ...previous, to: event.target.value }) })} className="mt-2 w-full rounded-xl border border-border bg-background p-2.5 text-foreground" /></label>
        </div>
      )}

      <div className="mb-3 flex items-center justify-between rounded-full border border-border bg-card px-3 py-2 text-center">
        <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonthKey(selectedMonth, -1))} className="grid h-9 w-9 place-items-center rounded-full text-xl text-muted-foreground hover:text-primary">‹</button>
        <div><p className="font-display text-sm font-semibold">{period === "Year" ? selectedMonth.slice(0, 4) : monthLabel(selectedMonth)}</p><p className="label-mono mt-1 text-muted-foreground">{filtered.length} transactions</p></div>
        <button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonthKey(selectedMonth, 1))} className="grid h-9 w-9 place-items-center rounded-full text-xl text-muted-foreground hover:text-primary">›</button>
      </div>

      {editingTargets && (
        <div className="responsive-overlay" onKeyDown={(event) => { if (event.key === "Escape") setEditingTargets(false); }}>
        <section className="responsive-overlay-card mb-3 rounded-[22px] border border-primary/40 bg-card p-4">
          <button type="button" onClick={() => setEditingTargets(false)} className="overlay-close font-mono text-xs text-muted-foreground">Close</button>
          <h2 className="font-display text-lg font-semibold">Monthly category targets</h2>
          <p className="mt-1 font-display text-xs text-muted-foreground">{monthLabel(selectedMonth)} · leave blank for no limit</p>
          <div className="mt-3 space-y-2">
            {Object.keys(CATEGORIES).map((category) => (
              <label key={category} className="flex items-center gap-3 border-t border-border py-2 first:border-0">
                <CategoryIcon category={category} className="h-5 w-5 shrink-0" />
                <span className="min-w-0 flex-1 truncate font-display text-sm">{category}</span>
                <input aria-label={`${category} target`} type="text" inputMode="decimal" min="0" placeholder="0" value={targetDraft[category] ?? ""} onChange={(event) => setTargetDraft((draft) => ({ ...draft, [category]: sanitizeMoneyInput(event.target.value) }))} className="w-24 rounded-xl border border-border bg-background px-3 py-2 font-display text-sm text-foreground placeholder:text-muted-foreground/50" />
              </label>
            ))}
          </div>
          <ActionButton onClick={() => void saveTargets()} disabled={savingTargets}>{savingTargets ? "Saving…" : "Save targets"}</ActionButton>
        </section>
        </div>
      )}

      {filtered.length === 0 ? (
        <section className="rounded-[22px] border border-border bg-card px-4 py-12 text-center">
          <CategoryIcon category="Bills" className="mx-auto h-14 w-14 text-muted-foreground" />
          <h2 className="mt-4 font-display text-lg font-semibold">No transactions</h2>
          <p className="mt-1 font-display text-[13px] text-muted-foreground">Your charts appear after your first expense.</p>
          <Link to="/voice" className="mt-5 inline-block rounded-full bg-primary px-5 py-3 font-display text-sm font-semibold text-primary-foreground">Add my first expense</Link>
        </section>
      ) : (
        <div className="analysis-grid">
          <section className="mb-3 rounded-[22px] border border-border bg-card px-0 py-1.5"><CategoryDonut items={filtered} /></section>
          <section className="mb-3 rounded-[22px] border border-border bg-card p-4">
            {groups.map((group) => {
              const target = period === "Month" ? monthTargets[group.category] ?? 0 : 0;
              const ratio = target > 0 ? group.amount / target : group.amount / (target > 0 ? target : max);
              const approaching = target > 0 && moneyAtLeastPercent(group.amount, target, 80) && group.amount <= target;
              const over = target > 0 && group.amount > target;
              const barColor = over ? "var(--destructive)" : approaching ? "var(--warning)" : categoryColor(group.category);
              const peer = showPeers ? peerBy.get(group.category) : undefined;
              return (
                <div key={group.category} className="border-t border-border py-3 first:border-0 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2"><span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] bg-background"><CategoryIcon category={group.category} className="h-4 w-4" /></span><span className="truncate font-display text-sm">{group.category}</span></span>
                    <strong className="shrink-0 font-display text-sm">{inr(group.amount)}</strong>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%`, background: barColor }} /></div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground"><span>{target > 0 ? `${inr(target)} target` : `${moneyPercent(group.amount, total)}% of spending`}</span>{target > 0 && <span>{moneyPercent(group.amount, target)}%</span>}</div>
                  {(approaching || over) && <p className={`mt-2 rounded-lg px-2.5 py-1.5 font-display text-[11px] ${over ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning"}`}>{over ? `Over target by ${inr(group.amount - target)}` : `Approaching target · ${inr(target - group.amount)} left`}</p>}
                  {showPeers && <p className="mt-2 font-mono text-[10px] leading-relaxed text-muted-foreground">{peer && peer.students >= 3 ? `Peer average ${inr(peer.average)} · ${peer.students >= 3 ? `${peer.students} opted in` : ""}` : "Peer average appears when enough people have opted in."}</p>}
                </div>
              );
            })}
            {!showPeers && <p className="mt-3 border-t border-border pt-3 font-mono text-[10px] text-muted-foreground">Peer comparison is shown for the current month.</p>}
          </section>
        </div>
      )}

      {selectedMonthExpenses.length > 0 && (
        <section className="rounded-[22px] border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3"><h2 className="font-display text-sm font-semibold">Weekly expenses</h2><span className="font-mono text-[10px] text-muted-foreground">{monthLabel(selectedMonth)}</span></div>
          <div className="mt-6 flex h-40 items-end gap-3">
            {weekly.map((week) => <div key={week.week} className="flex flex-1 flex-col items-center gap-2"><span className="font-mono text-[9px] text-muted-foreground">{inr(week.amount)}</span><div className="w-full rounded-t-md bg-primary/70" style={{ height: `${Math.max(2, (week.amount / weeklyMax) * 100)}px` }} /><span className="font-mono text-[9px] text-muted-foreground">{week.week}</span></div>)}
          </div>
        </section>
      )}
    </PageShell>
  );
}
