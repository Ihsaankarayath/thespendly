# Daily overview in the Monthly History report

Add the day-by-day breakdown (already on the Expenses page) into the History report, between the month-by-month table and the budget trend graph.

## Page order in the report

1. Month-by-month analysis table (unchanged)
2. Daily overview for the current month — each day with its expenses and the day's total on the right
3. Budget trend graph (unchanged)

## What changes

### History page (screen + Print / save as PDF)
- A new "Daily overview — <current month>" section appears under the month table, listing each day of the current month that has expenses, newest first.
- Each day shows the date label on the left (Today / Yesterday / e.g. WED, 3 SEP 2026), that day's expenses underneath (subcategory + category), and the day total on the right.
- Print CSS places this section on its own page, so the printed PDF comes out as table → daily overview → trend graph.
- Days with no expenses are skipped; if the current month has no expenses yet, the section shows a short "No expenses recorded this month yet" line.

### CSV export
- After the existing month rows, the CSV gains a blank line and a second block:
  `Date,Subcategory,Category,Amount` rows for the current month, with a `<date>,,,TOTAL,<day total>` style total row per day.

### Emailed monthly PDF
- The generated PDF gains a middle page with the same daily overview for the report month, keeping the trend chart as the last page.

## Technical notes

- `src/routes/history.tsx`: reuse the day-grouping logic pattern from `src/routes/expenses.tsx` (group `expenses` by `e.date` filtered to `currentMonthKey`, sum per day, sort keys descending, label via `Intl.DateTimeFormat` + `todayKey`). Extract it into a small shared helper in `src/lib/budget-store.tsx` or a new `src/lib/expense-days.ts` so both pages use one implementation.
- Print layout uses the existing `print:` utility classes and a `print:break-before-page` on the new section; no new tokens or colors.
- `src/lib/monthly-report-pdf.ts`: accept an optional `days: { label: string; total: number; items: { name: string; category: string; amount: number }[] }[]` and draw them on a page inserted before the trend chart, paginating when a month's days overflow one page.
- `src/routes/api/public/hooks/monthly-report.ts`: widen the per-user transactions query to also select `occurred_on`, subcategory and category names for the report month, build the `days` array, and pass it to `buildMonthlyReportPdf`.
