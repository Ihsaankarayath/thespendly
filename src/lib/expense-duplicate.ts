type ExpenseMatch = { amount: number; category: string; date: string };

/** Call with only the active budget's expense ledger. Names are intentionally ignored. */
export function hasDuplicateExpense(expenses: readonly ExpenseMatch[], candidate: ExpenseMatch): boolean {
  return expenses.some((expense) => expense.amount === candidate.amount
    && expense.category === candidate.category && expense.date === candidate.date);
}