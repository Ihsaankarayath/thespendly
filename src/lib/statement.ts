import { moneyDecimal } from "./money";
/**
 * Shared builders for the Monthly Statement (screen, CSV and PDF).
 */
import type { CategoryTotal, ExpenseDay, StatementSummary } from "./expense-days";

export type StatementRow = { month: string; budget: number; expenses: number; savings: number };

export type StatementData = {
  monthKey: string;
  monthLabel: string;
  summary: StatementSummary;
  categories: CategoryTotal[];
  days: ExpenseDay[];
  rows: StatementRow[];
  detailed: boolean;
  sample: boolean;
  targets: Record<string, number>;
};

const csvCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;

export function statementCsv(d: StatementData) {
  const lines: string[] = [`Monthly statement - ${d.monthLabel}`, ""];
  lines.push("Summary");
  lines.push(`Total spent,${moneyDecimal(d.summary.total)}`);
  if (d.summary.highest)
    lines.push(`Highest category,${csvCell(d.summary.highest.category)},${moneyDecimal(d.summary.highest.total)}`);
  if (d.summary.lowest)
    lines.push(`Lowest category,${csvCell(d.summary.lowest.category)},${moneyDecimal(d.summary.lowest.total)}`);

  if (d.categories.length) {
    lines.push("");
    lines.push("Category,Subcategory,Amount");
    for (const c of d.categories) {
      lines.push(`${csvCell(c.category)},,${moneyDecimal(c.total)}`);
      for (const s of c.subcategories) lines.push(`,${csvCell(s.name)},${moneyDecimal(s.total)}`);
    }
  }

  lines.push("");
  lines.push("Month,Budget,Expenses,Savings");
  for (const r of d.rows) lines.push(`${csvCell(r.month)},${moneyDecimal(r.budget)},${moneyDecimal(r.expenses)},${moneyDecimal(r.savings)}`);

  if (d.days.length) {
    lines.push("");
    lines.push(`Daily overview - ${d.monthLabel}`);
    lines.push(`Date,Subcategory,Category,Amount${d.sample ? ",is_sample" : ""}`);
    for (const day of d.days) {
      for (const e of day.items) lines.push(`${day.key},${csvCell(e.name)},${csvCell(e.category)},${moneyDecimal(e.amount)}${d.sample ? ",true" : ""}`);
      lines.push(`${day.key},TOTAL,,${moneyDecimal(day.total)}${d.sample ? ",true" : ""}`);
    }
  }
  return lines.join("\n");
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadStatementCsv(d: StatementData) {
  download(
    new Blob([statementCsv(d)], { type: "text/csv" }),
    `${d.sample ? "spendly-sample-statement" : "spendly-statement"}-${d.monthKey}.csv`,
  );
}

export async function downloadStatementPdf(d: StatementData, name: string) {
  const { buildMonthlyReportPdf } = await import("./monthly-report-pdf");
  const bytes = await buildMonthlyReportPdf({
    name,
    reportMonthLabel: d.monthLabel,
    rows: d.rows,
    days: d.days.map((day) => ({
      label: day.label,
      total: day.total,
      items: day.items.map((i) => ({ name: i.name, category: i.category, amount: i.amount })),
    })),
    categories: d.categories.map((category) => ({ ...category, target: d.targets[category.category] ?? 0 })),
    sample: d.sample,
  });
  download(
    new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }),
    `${d.sample ? "spendly-sample-statement" : "spendly-statement"}-${d.monthKey}.pdf`,
  );
}

export const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

/** Shift a YYYY-MM key by a number of months. */
export function shiftMonthKey(key: string, delta: number) {
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7)) - 1 + delta;
  const d = new Date(y, m, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string) {
  return `${MONTH_NAMES[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
}
