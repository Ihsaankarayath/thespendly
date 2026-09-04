# Monthly Statement section on History

Add a per-month statement list to the History page, a dedicated statement page per month, and a richer report layout (summary stats + category/subcategory totals) used on screen, in the PDF and in the CSV.

## History page

Below the existing "Download report (CSV)" / "Print / save as PDF" buttons:

- New section labelled `MONTHLY STATEMENT` in the same small uppercase muted style as other section labels.
- Rows for the last 3 months (newest first), styled like the daily breakdown: month name on the left, thin divider between rows, actions right-aligned.
- Each row has `Download` and `Print`. `Download` opens a small inline menu with two choices: `CSV` and `PDF`.
- Clicking the month name opens that month's statement page.
- If more than 3 months exist, a `View more` button below the list reveals the remaining older months in the same row style.

## Statement page (per month)

New route `/statement/<month-key>` (e.g. `/statement/2026-08`), styled to match the app and printable cleanly (nav/footer/buttons hidden on print). Content order, top to bottom:

1. **Summary stats** — three metrics side by side: total spent for the month, highest spending category with amount, lowest spending category with amount.
2. **Category totals** — each category with its month total, with its subcategories nested underneath in lighter, indented, smaller text and amounts right-aligned. Categories and subcategories with zero spend are omitted entirely.
3. **Existing content unchanged** — the Month / Budget / Expenses / Savings table, the daily overview and the trend, exactly as today.

Page actions: `Print / save as PDF` and `Download` (CSV or PDF).

## PDF and CSV

- The generated PDF gains a first page with the same summary stats and category/subcategory totals, then the existing table page, daily overview page and trend page.
- The CSV gains, before the existing month rows, a summary block (`Total spent`, `Highest category`, `Lowest category`) and a `Category,Subcategory,Amount` block with zero rows omitted.
- The emailed monthly report PDF uses the same builder, so it picks up the new first page automatically.

## Data scope

Only the current month's individual expense rows are loaded in the app, so category and subcategory detail is available for the current month. For older months the statement shows the summary stats and the month table from stored totals, with a short line noting that detailed category breakdown isn't available for that month. (Loading older months' detail can be added later if wanted.)

## Technical notes

- `src/lib/expense-days.ts` gains a `categoryBreakdown(expenses)` helper returning `{ category, total, subcategories: { name, total }[] }[]` sorted by total, zero entries filtered, plus `summaryStats()` for total/highest/lowest.
- `src/routes/statement.$month.tsx`: new route reading `useBudget()`, resolving the month key from params, reusing `groupByDay` and the new helpers; `head()` with its own title/description.
- `src/routes/history.tsx`: add the `MONTHLY STATEMENT` section with a `showAll` state and a small download-format popover; existing CSV/print behaviour untouched.
- `src/lib/monthly-report-pdf.ts`: accept `summary` and `categories` and draw the new first page before the existing table page; keep all current pages unchanged in order.
- Client-side PDF download reuses `buildMonthlyReportPdf` in the browser via a Blob download; no new dependency (pdf-lib is already installed).
- No new colors or tokens; thin dividers, monospace uppercase labels, right-aligned amounts.
