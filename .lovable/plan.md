# Add missing expense dates

## What will change

- Add a mint “+ Add a past date” action beside the daily expense breakdown.
- Open an inline form containing the existing styled calendar, category, subcategory, and amount controls.
- Restrict the calendar to dates before today in the user’s current timezone, within the month shown by the Expenses page.
- Reset the subcategory when its category changes, matching the normal Add Expense form.

## Saving and ordering

- Make expense creation return a confirmed success result instead of updating the screen when the database insert fails.
- Keep the form open and show an error if saving fails; close and clear it only after a confirmed save.
- Reuse the existing day-grouping sort so a newly created date section lands in chronological order automatically.
- Keep Today/Yesterday collapsed behavior intact; if the new day is older, reveal it through the existing “View more” flow without duplicates.

## Verification

- Add an expense to a currently missing past day and confirm its section is correctly positioned.
- Refresh the signed-in page and confirm the new expense remains.
- Verify “View more,” existing per-day pencil forms, edit, and delete still work.
- Check desktop and mobile layouts, plus the focused automated tests for date grouping and date restrictions.

## Technical details

- Reuse the Shadcn calendar used by the Goals picker, with `pointer-events-auto` and timezone-derived date bounds refreshed whenever it opens.
- Update the shared expense-store API to return `Promise<boolean>` for inserts while preserving guest-mode storage behavior.
- No database schema or access-policy changes are needed.
