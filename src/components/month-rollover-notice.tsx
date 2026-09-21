import { useEffect, useState } from "react";
import { useBudget } from "../lib/budget-store";

const KEY = "spendly.lastSeenMonth";

/**
 * Subtle banner shown once when the app rolls into a new calendar month
 * (in the user's own timezone), explaining what was recalculated.
 */
export function MonthRolloverNotice() {
  const { currentMonthKey, currentMonthLabel, splurge } = useBudget();
  const [previous, setPrevious] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = localStorage.getItem(KEY);
    if (!seen) {
      localStorage.setItem(KEY, currentMonthKey);
      return;
    }
    if (seen !== currentMonthKey) setPrevious(seen);
  }, [currentMonthKey]);

  if (!previous) return null;

  const dismiss = () => {
    localStorage.setItem(KEY, currentMonthKey);
    setPrevious(null);
  };

  return (
    <div className="mb-10 flex flex-wrap items-start justify-between gap-4 border border-primary/30 bg-primary/[0.06] px-6 py-5 print:hidden">
      <div>
        <p className="label-mono text-primary">New month - {currentMonthLabel}</p>
        <p className="mt-2 max-w-2xl font-mono text-xs leading-relaxed text-muted-foreground">
          Your budget carried forward from the previous month. Expenses, totals and the dashboard
          now count {currentMonthLabel} only; last month moved into History.
          {splurge.enabled && splurge.period === "monthly"
            ? " Your splurge allowance reset to its full limit."
            : ""}{" "}
          Savings goals and their progress carried over unchanged.
        </p>
      </div>
      <button onClick={dismiss} className="label-mono text-muted-foreground hover:text-primary">
        Dismiss
      </button>
    </div>
  );
}
