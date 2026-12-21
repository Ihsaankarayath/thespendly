import { moneyAtLeastPercent } from "@/lib/money";
import { CategoryIcon } from "./app-icons";
import { inr } from "@/lib/budget-store";
import type { StatementData } from "@/lib/statement";

export function StatementDocument({ data, compact = false }: { data: StatementData; compact?: boolean }) {
  const { summary, categories, days, rows, targets } = data;
  return (
    <article className={`statement-document rounded-xl border border-border p-3.5 ${compact ? "max-h-[420px] overflow-y-auto" : ""}`}>
      {data.sample && <p className="label-mono text-destructive">Sample data</p>}
      <h2 className="mt-1 font-display text-[22px] font-bold">{data.monthLabel}</h2>
      <p className="font-display text-[11px] text-muted-foreground">{data.sample ? "Sample budget" : "My budget"} · Monthly statement</p>

      <section className="statement-print-overview mt-5">
        <h3 className="statement-heading">Summary</h3>
        <div className="mt-2 grid grid-cols-3 gap-3">
          <div><p className="statement-stat-label">Total spent</p><p className="statement-stat-value text-primary">{inr(summary.total)}</p></div>
          <div><p className="statement-stat-label">Highest category</p><p className="statement-stat-value">{summary.highest ? inr(summary.highest.total) : " - "}</p><p className="statement-stat-label">{summary.highest?.category ?? ""}</p></div>
          <div><p className="statement-stat-label">Lowest category</p><p className="statement-stat-value">{summary.lowest ? inr(summary.lowest.total) : " - "}</p><p className="statement-stat-label">{summary.lowest?.category ?? ""}</p></div>
        </div>
      </section>

      <section className="statement-print-overview mt-5">
        <h3 className="statement-heading">Category totals</h3>
        {categories.length === 0 && <p className="mt-3 font-display text-xs text-muted-foreground">No expenses recorded for this month.</p>}
        {categories.map((category) => {
          const target = targets[category.category] ?? 0;
          const over = target > 0 && category.total > target;
          const approaching = moneyAtLeastPercent(category.total, target, 80);
          return (
            <div key={category.category} className="mt-3">
              <div className="statement-row">
                <strong className="flex min-w-0 items-center gap-2"><CategoryIcon category={category.category} className="h-[18px] w-[18px] shrink-0" /><span className="truncate">{category.category}</span></strong>
                <strong className="shrink-0">{inr(category.total)}</strong>
              </div>
              {target > 0 && <p className={`mt-1 font-display text-[10px] ${over ? "text-destructive" : approaching ? "text-warning" : "text-muted-foreground"}`}>{over ? `Over target by ${inr(category.total - target)}` : `Target ${inr(target)} · ${inr(target - category.total)} left`}</p>}
              {category.subcategories.map((subcategory) => <div key={subcategory.name} className="statement-row statement-subrow"><span>{subcategory.name}</span><span>{inr(subcategory.total)}</span></div>)}
            </div>
          );
        })}
      </section>

      <section className="mt-5 print:break-before-page">
        <h3 className="statement-heading">Month against month</h3>
        <div className="statement-grid mt-2"><small>Month</small><small>Budget</small><small>Expenses</small><small>Savings</small></div>
        {rows.map((row) => <div key={row.month} className="statement-grid"><span>{row.month}</span><span>{inr(row.budget)}</span><span>{inr(row.expenses)}</span><span className={row.savings < 0 ? "text-destructive" : ""}>{inr(row.savings)}</span></div>)}
      </section>

      <section className="mt-5 print:break-before-page">
        <h3 className="statement-heading">Daily overview - {data.monthLabel}</h3>
        {days.length === 0 && <p className="mt-3 font-display text-xs text-muted-foreground">No daily entries for this month.</p>}
        {days.map((day) => (
          <div key={day.key} className="mt-2">
            <div className="statement-day"><strong>{day.label}</strong><strong>{inr(day.total)}</strong></div>
            {day.items.map((expense, index) => <div key={expense.id ?? `${day.key}-${index}`} className="statement-row"><span className="flex min-w-0 items-center gap-2"><CategoryIcon category={expense.category} className="h-[18px] w-[18px] shrink-0" /><span className="min-w-0"><span className="block truncate">{expense.name}</span><small className="statement-stat-label">{expense.category}</small></span></span><span className="shrink-0">{inr(expense.amount)}</span></div>)}
          </div>
        ))}
      </section>
    </article>
  );
}
