import { useMemo } from "react";
import { useBudget } from "./budget-store";
import { categoryBreakdown, groupByDay, summaryStats } from "./expense-days";
import { monthLabel, type StatementData } from "./statement";
import { monthKey } from "./timezone";

const MONTH_INDEX: Record<string, number> = {
  January: 0,
  February: 1,
  March: 2,
  April: 3,
  May: 4,
  June: 5,
  July: 6,
  August: 7,
  September: 8,
  October: 9,
  November: 10,
  December: 11,
};

/** Month keys available for a statement — current month first, then 5 older. */
export function useStatementMonths() {
  const { currentMonthKey, expenses, history, totalIncome } = useBudget();
  return useMemo(() => {
    const keys = new Set(
      expenses.map((expense) => expense.date.slice(0, 7)).filter(Boolean),
    );
    for (const row of history) {
      if (row.budget === 0 && row.expenses === 0) continue;
      const index = MONTH_INDEX[row.month.replace(" (current)", "")];
      if (index === undefined) continue;
      const year = Number(currentMonthKey.slice(0, 4));
      const currentIndex = Number(currentMonthKey.slice(5, 7)) - 1;
      const monthDate = new Date(year, currentIndex - (currentIndex - index + 12) % 12, 1);
      keys.add(monthKey(monthDate));
    }
    if (totalIncome > 0 || expenses.some((e) => e.date.startsWith(currentMonthKey))) {
      keys.add(currentMonthKey);
    }
    return Array.from(keys).sort().reverse();
  }, [currentMonthKey, expenses, history, totalIncome]);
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
    mode,
    categoryTargets,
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
      sample: mode === "demo",
      targets: categoryTargets[monthKey] ?? {},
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
    mode,
    categoryTargets,
  ]);
}
