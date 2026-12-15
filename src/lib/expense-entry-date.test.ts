import { test } from "node:test";
import assert from "node:assert/strict";
import { expenseEntryDate, isAllowedExpenseDate } from "./expense-entry-date";

test("expense dates allow today and earlier months but reject future days", () => {
  assert.equal(isAllowedExpenseDate("2026-12-16", "2026-12-16"), true);
  assert.equal(isAllowedExpenseDate("2026-12-15", "2026-12-16"), true);
  assert.equal(isAllowedExpenseDate("2026-11-05", "2026-12-16"), true);
  assert.equal(isAllowedExpenseDate("2026-12-17", "2026-12-16"), false);
  assert.equal(isAllowedExpenseDate("2027-01-01", "2026-12-16"), false);
});

test("date-only input does not normalize impossible dates into a different day", () => {
  assert.equal(expenseEntryDate("2026-02-30"), null);
  assert.equal(isAllowedExpenseDate("2026-02-30", "2026-12-16"), false);
});