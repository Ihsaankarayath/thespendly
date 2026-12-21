import type { Expense, Goal, Income, Profile } from "./budget-store";
import { rupeesToPaise } from "./money";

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
  const base = mode === "demo" ? `spendly.demo.${suffix}` : `spendly.${suffix}`;
  return MONEY_SUFFIXES.includes(suffix) ? `${base}.paise-v1` : base;
}

const MONEY_SUFFIXES = ["income", "expenses", "goals", "next-bill", "category-targets", "restaurant-plan"];

/** Copy legacy rupees once into versioned paise keys; never rescale an upgraded key or mix modes. */
export function upgradeLocalMoney(storage: Pick<Storage, "getItem" | "setItem">, mode: LocalBudgetMode) {
  for (const suffix of MONEY_SUFFIXES) {
    const key = localBudgetKey(mode, suffix);
    if (storage.getItem(key) !== null) continue;
    const legacyKey = mode === "demo" ? `spendly.demo.${suffix}` : `spendly.${suffix}`;
    const raw = storage.getItem(legacyKey);
    if (raw === null) continue;
    let legacy: unknown;
    try { legacy = JSON.parse(raw); } catch { continue; }
    let next: unknown = legacy;
    if (suffix === "income") next = Object.fromEntries(Object.entries(legacy as Income).map(([key, value]) => [key, rupeesToPaise(value)]));
    if (suffix === "expenses") next = (legacy as Expense[]).map((expense) => ({ ...expense, amount: rupeesToPaise(expense.amount) }));
    if (suffix === "goals") next = (legacy as Goal[]).map((goal) => ({ ...goal, target: rupeesToPaise(goal.target), saved: rupeesToPaise(goal.saved) }));
    if (suffix === "next-bill" || suffix === "restaurant-plan") next = rupeesToPaise(legacy);
    if (suffix === "category-targets") next = Object.fromEntries(Object.entries(legacy as Record<string, Record<string, number>>).map(([month, targets]) => [month, Object.fromEntries(Object.entries(targets).map(([category, amount]) => [category, rupeesToPaise(amount)]))]));
    storage.setItem(key, JSON.stringify(next));
  }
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
  for (const key of GUEST_STORAGE_KEYS) {
    storage.removeItem(key);
    storage.removeItem(`${key}.paise-v1`);
  }
  for (const suffix of MONEY_SUFFIXES) {
    storage.removeItem(`spendly.${suffix}`);
    storage.removeItem(localBudgetKey("guest", suffix));
  }
}
