# Expenses: make delete stick, and allow editing category/subcategory

## What's happening now

In `src/lib/budget-store.tsx`:

- `removeExpense` drops the expense from on-screen state and fires the database delete without waiting for it or checking the result (`void supabase.from("transactions").delete().eq("id", id)`). Any failure — a permission error, or an expense whose on-screen id was generated locally (created while signed out, or after an insert that returned no row) and therefore matches no database row — is silently ignored. The screen looks right until the next load, when the list is rebuilt from the database and the expense reappears.
- `updateExpense` can write amount, description, date and category, but the Expenses page only exposes an amount box, and the update never writes `subcategory_id`, so a category change would leave the old subcategory attached.

## Fix

### 1. Delete that actually persists (`removeExpense`)

- Remove from the screen immediately (keeps it snappy), then await the delete scoped to the signed-in user: match on the expense id and `user_id`.
- Treat "no row deleted" as a failure: if the id isn't a database id, fall back to locating the user's matching row (same date, amount, description, category) and delete that.
- If the delete errors or still matches nothing, restore the expense on screen, log the error, and show a toast so the removal isn't silently lost.

### 2. Edit category and subcategory too

- On the Expenses page (`src/routes/expenses.tsx`), the row Edit control expands into three inputs instead of one: category dropdown (same nine categories as the Add form, including Splurge), subcategory dropdown populated from the chosen category, and the amount box. Choosing a new category resets the subcategory to that category's first entry. Save and Cancel; existing per-row Delete unchanged.
- Save calls the existing `updateExpense` with the same expense id, so the row is updated in place — no new entry.
- In the store, extend `updateExpense` so a category change also resolves and writes the matching subcategory id (and clears a stale one when the pairing no longer exists), and await/check the write so a failure is logged and surfaced instead of swallowed.

## Verification

1. Delete an expense, refresh the page — it stays gone; confirm with a direct database check that the row is gone.
2. Sign out and back in — still gone.
3. Edit an expense's category, subcategory and amount, save, refresh — the same single row shows the new values, with no duplicate.
4. Category totals and daily totals on Expenses, plus the Dashboard, reflect the edited category.

## Scope

Only `src/lib/budget-store.tsx` (expense delete/update) and `src/routes/expenses.tsx` (edit row UI). No database schema changes.
