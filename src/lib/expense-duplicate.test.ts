import { test } from "node:test";
import assert from "node:assert/strict";
import { hasDuplicateExpense } from "./expense-duplicate";

const saved = { amount: 8050, category: "Transport", date: "2026-12-08", name: "Bus", subcategory: "Bus" };

test("duplicate matches amount, category and date, ignoring name and sub-category", () => {
  const candidate = { ...saved, name: "Auto ride", subcategory: "Auto" };
  assert.equal(hasDuplicateExpense([saved], candidate), true);
  assert.equal(hasDuplicateExpense([saved], { ...candidate, amount: 8051 }), false);
  assert.equal(hasDuplicateExpense([saved], { ...candidate, category: "Food" }), false);
  assert.equal(hasDuplicateExpense([saved], { ...candidate, date: "2026-12-09" }), false);
});

test("only the supplied active budget participates, including backdated dates", () => {
  assert.equal(hasDuplicateExpense([], saved), false);
  assert.equal(hasDuplicateExpense([saved], saved), true);
  const older = { ...saved, date: "2026-10-05" };
  assert.equal(hasDuplicateExpense([older], older), true);
});