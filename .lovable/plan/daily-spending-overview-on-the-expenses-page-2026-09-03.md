# Daily spending overview on the Expenses page

Group the expense list by day instead of showing one flat list with a date on every row.

## What changes

- The list on the right of the Expenses page becomes day-grouped, newest day first.
- Each day gets a header row: the date on the left (e.g. `WED, 3 SEP 2026`, in mint) and that day's total spend on the right, with a hairline rule under it.
- Under each header, only that day's expenses appear: subcategory name, category label underneath, amount on the right, plus the existing Edit / Delete actions. The date disappears from individual rows since the header already carries it.
- Today's group is labelled `TODAY` and yesterday's `YESTERDAY`, with the date alongside.
- Search and the category filter keep working; day headers and day totals reflect only the filtered rows, and empty days disappear.
- The overall "Total spent" figure at the bottom stays as is.

## Technical notes

- Change is confined to `src/routes/expenses.tsx` (presentation only) — no store, schema, or query changes.
- Build the grouping with a `useMemo` over the already-filtered list, keyed by `e.date` (`YYYY-MM-DD`), summing amounts per day and sorting keys descending.
- Format day labels with `Intl.DateTimeFormat`; compare against `todayKey` from `useBudget()` for the TODAY/YESTERDAY labels so it respects the user's timezone.
- Reuse existing type styles (`label-mono`, `font-display`, `border-border`) — no new tokens or colors.
