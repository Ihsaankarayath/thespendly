import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatMoney, moneyAtLeastPercent, moneyDecimal, moneyPercent, parseMoneyInput, rupeesToPaise, sanitizeMoneyInput } from "./money";
import { categoryBreakdown, groupByDay } from "./expense-days";
import { statementCsv } from "./statement";

describe("exact decimal money", () => {
  it("keeps seven rupee digits, one point and two paise digits", () => {
    assert.equal(sanitizeMoneyInput("₹12345678.5x0.9"), "1234567.50");
  });
  it("parses 80.50 and 12.75 as whole paise", () => {
    assert.equal(parseMoneyInput("80.50"), 8050);
    assert.equal(parseMoneyInput("12.75"), 1275);
    assert.equal(parseMoneyInput("."), null);
    assert.equal(parseMoneyInput("0"), 0);
  });
  it("adds paise without floating point errors", () => {
    assert.equal(rupeesToPaise("0.10") + rupeesToPaise("0.20"), 30);
    assert.equal(moneyDecimal(8050 + 1275), "93.25");
  });
  it("preserves whole rupee values and uses Indian grouping", () => {
    assert.equal(formatMoney(rupeesToPaise("1600")), "₹1,600");
    assert.equal(formatMoney(rupeesToPaise("123456.50")), "₹1,23,456.50");
    assert.equal(moneyDecimal(rupeesToPaise("1600")), "1600.00");
  });
  it("computes alert percentages from exact paise", () => {
    assert.equal(moneyPercent(8050, 10000), 81);
    assert.equal(moneyAtLeastPercent(8050, 10000, 80), true);
    assert.equal(moneyAtLeastPercent(7999, 10000, 80), false);
  });
  it("keeps category, daily, remaining and savings totals exact", () => {
    const items = [{ amount: 8050, name: "Bus", category: "Transport", date: "2026-12-08" }, { amount: 1275, name: "General", category: "Transport", date: "2026-12-08" }];
    assert.equal(categoryBreakdown(items)[0]?.total, 9325);
    assert.equal(groupByDay(items)[0]?.total, 9325);
    assert.equal(formatMoney(10000 - 9325), "₹6.75");
    assert.equal(formatMoney(-50), "₹-0.50");
  });
  it("writes two decimals in CSV, including whole rupees", () => {
    const csv = statementCsv({ monthKey: "2026-12", monthLabel: "December 2026", summary: { total: 8050, highest: null, lowest: null }, categories: [], days: [], rows: [{ month: "December", budget: 160000, expenses: 8050, savings: 151950 }], detailed: true, sample: false, targets: {} });
    assert.ok(csv.includes("Total spent,80.50"));
    assert.ok(csv.includes('"December",1600.00,80.50,1519.50'));
  });
});