import { useMemo } from "react";
import { useBudget } from "./budget-store";
import { categoryBreakdown, groupByDay, summaryStats } from "./expense-days";
import { monthLabel, shiftMonthKey, type StatementData } from "./statement";

/** Month keys available for a statement — current month first, then 5 older. */
export function useStatementMonths() {
  const { currentMonthKey } = useBudget();
  return useMemo(
    () => Array.from({ length: 6 }, (_, i) => shiftMonthKey(currentMonthKey, -i)),
    [currentMonthKey],
  );
}

export function useStatementData(monthKey: string): StatementData {
  const {
    history,
    totalIncome,
    totalExpenses,
    currentMonthKey,
    currentMonthName,
    expenses,
    todayKey,
  } = useBudget();

  return useMemo(() => {
    const rows = [
      ...history,
      { month: `${currentMonthName} (current)`, budget: totalIncome, expenses: totalExpenses },
    ].map((r) => ({ ...r, savings: r.budget - r.expenses }));

    const monthExpenses = expenses.filter((e) => (e.date ?? "").slice(0, 7) === monthKey);
    const detailed = monthExpenses.length > 0 || monthKey === currentMonthKey;
    const categories = categoryBreakdown(monthExpenses);

    return {
      monthKey,
      monthLabel: monthLabel(monthKey),
      summary: summaryStats(categories),
      categories,
      days: groupByDay(monthExpenses, todayKey),
      rows,
      detailed,
    };
  }, [
    monthKey,
    history,
    totalIncome,
    totalExpenses,
    currentMonthKey,
    currentMonthName,
    expenses,
    todayKey,
  ]);
}
