import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clearGuestBudget,
  countGuestEntries,
  localBudgetKey,
  upgradeLocalMoney,
  type GuestBudgetSnapshot,
} from "./guest-budget";

const emptySnapshot: GuestBudgetSnapshot = {
  income: { allowance: 0, scholarship: 0, parents: 0, partTime: 0, savingsTarget: 0 },
  expenses: [],
  goals: [],
  profile: {
    name: "",
    college: "",
    course: "",
    year: "",
    email: "",
    phone: "",
    lifestyle: "",
    accommodation: "",
    timezone: "Asia/Kolkata",
  },
  nextPayday: "",
  nextBill: 0,
};

test("guest and demo budgets use different storage keys", () => {
  assert.equal(localBudgetKey("guest", "expenses"), "spendly.expenses.paise-v1");
  assert.equal(localBudgetKey("demo", "expenses"), "spendly.demo.expenses.paise-v1");
});

test("an empty guest budget does not offer an import", () => {
  assert.equal(countGuestEntries(emptySnapshot), 0);
});

test("each guest expense, goal, budget setup, and real profile counts once", () => {
  const snapshot: GuestBudgetSnapshot = {
    ...emptySnapshot,
    income: { ...emptySnapshot.income, allowance: 12000 },
    expenses: [
      { id: "1", name: "Metro", category: "Transport", amount: 80, date: "2026-12-10" },
      { id: "2", name: "Groceries", category: "Food", amount: 600, date: "2026-12-11" },
    ],
    goals: [{ id: "3", name: "Laptop", target: 50000, saved: 2000, deadline: "2027-06-01" }],
    profile: { ...emptySnapshot.profile, name: "Ihsan" },
  };
  assert.equal(countGuestEntries(snapshot), 5);
});

test("clearing a guest budget leaves demo data untouched", () => {
  const removed: string[] = [];
  clearGuestBudget({ removeItem: (key) => removed.push(key) });
  assert.ok(removed.includes("spendly.expenses"));
  assert.ok(removed.includes("spendly.guest-import-key"));
  assert.ok(!removed.includes("spendly.demo.expenses"));
});

test("legacy rupees are copied once to paise keys without changing demo data", () => {
  const entries = new Map([
    ["spendly.expenses", JSON.stringify([{ amount: 80.50 }])],
    ["spendly.demo.expenses", JSON.stringify([{ amount: 12.75 }])],
  ]);
  const storage = { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value); } };
  upgradeLocalMoney(storage, "guest");
  upgradeLocalMoney(storage, "guest");
  assert.equal(JSON.parse(entries.get(localBudgetKey("guest", "expenses"))!)[0].amount, 8050);
  assert.equal(JSON.parse(entries.get("spendly.demo.expenses")!)[0].amount, 12.75);
  assert.equal(entries.has(localBudgetKey("demo", "expenses")), false);
});
