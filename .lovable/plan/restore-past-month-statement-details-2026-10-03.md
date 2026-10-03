# Restore past-month statement details

September's 116 individual expense records still exist in the database and total ₹63,282.90, matching the rounded ₹63,283 shown in History. The issue is that the app loads six months of transactions for History totals but deliberately keeps only the current month's expense records in shared state, while the Statement helper explicitly disables details for every past month.

## Changes

- Keep all expense transactions already loaded for the six-month History window in shared state instead of discarding past-month entries.
- Continue calculating the Expenses page, dashboard, and current-month totals from the current month only, preserving their existing behavior.
- Build statement summary totals, highest/lowest category, category/subcategory totals, and daily groups from the selected month's saved expense records for both current and past months.
- Replace the past-month unavailable message with the existing empty-month message only when the selected month genuinely has no expense records.
- Keep statement CSV, downloaded PDF, print layout, and History totals structurally unchanged; they will receive the restored selected-month detail through the shared statement data.

## Verification

- Confirm September 2026 shows ₹63,282.90/₹63,283 according to existing currency formatting, populated highest/lowest categories, category totals, and chronological daily sections.
- Confirm the totals reconcile with the 116 September database records.
- Confirm current-month Expenses and Dashboard remain scoped to the current month.
- Verify refresh persistence and a clean app build.

## Technical notes

- `src/lib/budget-store.tsx`: map all expense rows from the existing six-month transaction query into `expenses`; retain `monthExpenses` as the current-month selector.
- `src/lib/use-statement.ts`: remove the current-month-only gate and filter `expenses` by the requested `YYYY-MM` key for every statement.
- `src/routes/statement.$month.tsx`: show the empty state based on `categories.length`, not whether the selected month is current.
