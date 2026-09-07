# Fix: Goal "Remove" doesn't persist to the database

## What's wrong

In `src/lib/budget-store.tsx`, `removeGoal` removes the goal from on-screen state and fires a delete request — but the request is fired-and-forgotten (`void`, never awaited, errors swallowed). So when the delete silently fails, nothing tells the user, and on next load the goal list is rebuilt from the database — the "removed" goal comes back.

Ways the delete can silently miss:

- The goal's local ID doesn't match a database row ID (goal created while signed out, or an insert that failed earlier and left a local-only ID). The delete then matches zero rows.
- The delete rejects (network/permission) and the error is thrown away — no log, no retry, no UI feedback.

## Fix (in `src/lib/budget-store.tsx`, `removeGoal` only)

1. **Await the delete and check the result.** Turn `removeGoal` into an async delete that:
   - Removes the goal from state optimistically (current behavior — UI stays snappy).
   - Sends the delete scoped to the signed-in user: `.delete().eq("id", id).eq("user_id", user.id)`.
   - If the goal's ID is not a database ID (locally created, never synced), first looks up the user's matching database row (by name + target amount) and deletes that row instead.
   - If the delete returns an error or affects zero rows, logs it, restores the goal in state, and surfaces a toast so the user knows the removal didn't save.
2. **No other pages or features touched** — only goal removal.

## Verification

1. Sign in, open Goals, remove a goal → confirm the row is gone from the `savings_goals` table (direct database query), not just the screen.
2. Refresh the page → goal stays gone.
3. Sign out, sign back in → goal still gone.
4. Confirm a deliberately failing delete (e.g. local-only goal while offline) restores the goal and shows an error toast instead of pretending it worked.
