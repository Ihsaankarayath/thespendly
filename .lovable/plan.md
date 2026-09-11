# Fix Planner income overwrites across devices

## What is happening

Opening Planner does not currently auto-save the loaded values. The actual risk is the save path: every keystroke starts an unawaited sequence that updates the monthly budget, deletes each income row, and reinserts it. Those requests can overlap and finish out of order, so an older value can become the final stored value. A second device can also submit a stale full Planner snapshot with no conflict check.

## Changes

1. **Make each monthly income save atomic in the database**
   - Add a revision number to each monthly budget.
   - Add an authenticated database function that locks the current month, checks the caller's expected revision, and updates the budget plus all four income sources in one transaction.
   - Keep all access tied to the signed-in user; clients cannot choose another user ID.

2. **Serialize and debounce Planner saves**
   - Keep input updates immediate on screen, but combine rapid typing into one save.
   - Allow only one save at a time so an older request cannot finish after a newer request.
   - Track the revision loaded from the database and pass it with every save.

3. **Protect against stale data from another device**
   - If another device has already saved a newer revision, reject the stale save instead of overwriting it.
   - Reload the current values from the database and show a clear message that newer Planner data was found.
   - Refresh Planner data when the tab regains focus so returning devices pick up recent changes sooner.

4. **Handle failures visibly**
   - Stop swallowing save errors.
   - Restore/reload confirmed database values after a failed save and show an error toast.

## Verification

- Type several values quickly and confirm only the latest complete set persists after refresh.
- Open the same account in two sessions, save on one, then attempt a stale edit on the other; confirm the newer saved data is not overwritten.
- Refresh and navigate away/back; confirm values remain unchanged.
- Confirm simply opening Planner never writes defaults or local guest values to the signed-in account.
