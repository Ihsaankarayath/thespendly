import type { Expense, Goal, Income, Profile } from "./budget-store";

export type LocalBudgetMode = "guest" | "demo";

export type GuestBudgetSnapshot = {
  income: Income;
  expenses: Expense[];
  goals: Goal[];
  profile: Profile;
  nextPayday: string;
  nextBill: number;
};

export const GUEST_STORAGE_KEYS = [
  "spendly.income",
  "spendly.expenses",
  "spendly.goals",
  "spendly.profile",
  "spendly.next-payday",
  "spendly.next-bill",
  "spendly.guest-import-key",
] as const;

export function localBudgetKey(mode: LocalBudgetMode, suffix: string) {
  return mode === "demo" ? `spendly.demo.${suffix}` : `spendly.${suffix}`;
}

export function countGuestEntries(snapshot: GuestBudgetSnapshot) {
  const income = snapshot.income;
  const hasIncome =
    income.allowance +
      income.scholarship +
      income.parents +
      income.partTime +
      income.savingsTarget >
      0 ||
    Boolean(snapshot.nextPayday) ||
    snapshot.nextBill > 0;
  const profile = snapshot.profile;
  const hasProfile = [
    profile.name,
    profile.college,
    profile.course,
    profile.year,
    profile.email,
    profile.phone,
    profile.lifestyle,
    profile.accommodation,
  ].some((value) => value.trim().length > 0);

  return (
    snapshot.expenses.length +
    snapshot.goals.length +
    (hasIncome ? 1 : 0) +
    (hasProfile ? 1 : 0)
  );
}

export function clearGuestBudget(storage: Pick<Storage, "removeItem">) {
  for (const key of GUEST_STORAGE_KEYS) storage.removeItem(key);
}
