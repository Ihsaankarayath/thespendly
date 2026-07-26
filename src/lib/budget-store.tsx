import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Expense = {
  id: string;
  name: string;
  category: string;
  amount: number;
  date: string;
};

export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  deadline: string;
};

export type Income = {
  allowance: number;
  scholarship: number;
  parents: number;
  partTime: number;
  savingsTarget: number;
};

export type MonthRecord = { month: string; budget: number; expenses: number };

export const CATEGORIES: Record<string, string[]> = {
  Accommodation: ["PG Rent", "Hostel Fee", "Electricity"],
  Food: ["Mess", "Restaurants", "Groceries", "Snacks"],
  Transport: ["Metro", "BMTC Bus", "Auto", "Fuel"],
  Bills: ["Mobile Recharge", "Internet", "OTT Subscriptions"],
  Education: ["Books", "Stationery", "Lab Fees", "Online Courses"],
  Personal: ["Shopping", "Clothes", "Haircut"],
  Entertainment: ["Movies", "Cafés", "Trips", "Gaming"],
  Emergency: ["Medicine", "Hospital", "Unexpected"],
};

export const CATEGORY_NAMES = Object.keys(CATEGORIES);

const defaultIncome: Income = {
  allowance: 14000,
  scholarship: 2000,
  parents: 1500,
  partTime: 500,
  savingsTarget: 2400,
};

const defaultExpenses: Expense[] = [
  { id: "e1", name: "PG Rent", category: "Accommodation", amount: 8000, date: "2026-07-01" },
  { id: "e2", name: "Mess", category: "Food", amount: 2600, date: "2026-07-02" },
  { id: "e3", name: "Restaurants", category: "Food", amount: 1400, date: "2026-07-09" },
  { id: "e4", name: "Metro", category: "Transport", amount: 900, date: "2026-07-05" },
  { id: "e5", name: "BMTC Bus", category: "Transport", amount: 600, date: "2026-07-12" },
  { id: "e6", name: "Internet", category: "Bills", amount: 500, date: "2026-07-03" },
  { id: "e7", name: "Books", category: "Education", amount: 700, date: "2026-07-08" },
  { id: "e8", name: "Movies", category: "Entertainment", amount: 850, date: "2026-07-15" },
  { id: "e9", name: "Clothes", category: "Personal", amount: 1200, date: "2026-07-18" },
];

const defaultGoals: Goal[] = [
  { id: "g1", name: "New Laptop", target: 80000, saved: 28000, deadline: "December 2026" },
  { id: "g2", name: "Emergency Fund", target: 20000, saved: 9500, deadline: "March 2027" },
  { id: "g3", name: "College Trip", target: 12000, saved: 4200, deadline: "October 2026" },
];

export const HISTORY: MonthRecord[] = [
  { month: "January", budget: 18000, expenses: 15000 },
  { month: "February", budget: 18000, expenses: 16200 },
  { month: "March", budget: 18000, expenses: 13500 },
  { month: "April", budget: 18000, expenses: 14800 },
  { month: "May", budget: 18000, expenses: 12900 },
  { month: "June", budget: 18000, expenses: 15600 },
];

export type Profile = {
  name: string;
  college: string;
  course: string;
  year: string;
  email: string;
  phone: string;
  lifestyle: string;
  accommodation: string;
};

const defaultProfile: Profile = {
  name: "Ihsan Karayath",
  college: "Christ University",
  course: "BCA",
  year: "2nd Year",
  email: "ihsan@student.christ.in",
  phone: "+91 98860 00000",
  lifestyle: "Moderate",
  accommodation: "PG",
};

type Store = {
  income: Income;
  setIncome: (i: Income) => void;
  expenses: Expense[];
  addExpense: (e: Omit<Expense, "id">) => void;
  updateExpense: (id: string, e: Partial<Expense>) => void;
  removeExpense: (id: string) => void;
  goals: Goal[];
  addGoal: (g: Omit<Goal, "id">) => void;
  contribute: (id: string, amount: number) => void;
  removeGoal: (id: string) => void;
  profile: Profile;
  setProfile: (p: Profile) => void;
  totalIncome: number;
  totalExpenses: number;
  remaining: number;
  byCategory: { name: string; amount: number }[];
  status: { label: string; tone: "good" | "warn" | "bad" };
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);

function persisted<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function BudgetProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [income, setIncome] = useState<Income>(defaultIncome);
  const [expenses, setExpenses] = useState<Expense[]>(defaultExpenses);
  const [goals, setGoals] = useState<Goal[]>(defaultGoals);
  const [profile, setProfile] = useState<Profile>(defaultProfile);

  useEffect(() => {
    setIncome(persisted("spendly.income", defaultIncome));
    setExpenses(persisted("spendly.expenses", defaultExpenses));
    setGoals(persisted("spendly.goals", defaultGoals));
    setProfile(persisted("spendly.profile", defaultProfile));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("spendly.income", JSON.stringify(income));
    localStorage.setItem("spendly.expenses", JSON.stringify(expenses));
    localStorage.setItem("spendly.goals", JSON.stringify(goals));
    localStorage.setItem("spendly.profile", JSON.stringify(profile));
  }, [hydrated, income, expenses, goals, profile]);

  const value = useMemo<Store>(() => {
    const totalIncome =
      income.allowance + income.scholarship + income.parents + income.partTime;
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const remaining = totalIncome - totalExpenses;
    const byCategory = CATEGORY_NAMES.map((name) => ({
      name,
      amount: expenses.filter((e) => e.category === name).reduce((s, e) => s + e.amount, 0),
    })).filter((c) => c.amount > 0);

    const ratio = totalIncome > 0 ? totalExpenses / totalIncome : 0;
    const status =
      ratio > 1
        ? ({ label: "Overspending", tone: "bad" } as const)
        : ratio > 0.85
          ? ({ label: "Moderate Spending", tone: "warn" } as const)
          : ({ label: "Healthy Budget", tone: "good" } as const);

    return {
      income,
      setIncome,
      expenses,
      addExpense: (e) => setExpenses((p) => [{ ...e, id: crypto.randomUUID() }, ...p]),
      updateExpense: (id, patch) =>
        setExpenses((p) => p.map((e) => (e.id === id ? { ...e, ...patch } : e))),
      removeExpense: (id) => setExpenses((p) => p.filter((e) => e.id !== id)),
      goals,
      addGoal: (g) => setGoals((p) => [...p, { ...g, id: crypto.randomUUID() }]),
      contribute: (id, amount) =>
        setGoals((p) => p.map((g) => (g.id === id ? { ...g, saved: g.saved + amount } : g))),
      removeGoal: (id) => setGoals((p) => p.filter((g) => g.id !== id)),
      profile,
      setProfile,
      totalIncome,
      totalExpenses,
      remaining,
      byCategory,
      status,
      reset: () => {
        setIncome(defaultIncome);
        setExpenses([]);
        setGoals(defaultGoals);
      },
    };
  }, [income, expenses, goals, profile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBudget() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBudget must be used inside BudgetProvider");
  return ctx;
}

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
