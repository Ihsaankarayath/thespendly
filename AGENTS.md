<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep the rolling six-month expense ledger in shared budget state; derive current-month screens through `monthExpenses` so past statements remain detailed.

- Voice entry: AI parsing runs in a TanStack server function (src/lib/voice-expense.functions.ts), not an edge function; categories live in src/lib/categories.ts so server and client share one list.

- Voice silence detection uses a per-recording RMS detector tested separately from microphone capture; keep recorder and Web Audio resources on the same stream and release them on stop/unmount to avoid lingering microphone access.

- Keep demo, guest, and account budget state isolated: demo edits use demo-scoped device storage, guest edits use guest-scoped device storage, and account edits use cloud data. Route guest imports through the idempotent import function so authentication and retries cannot merge or duplicate budgets.
- Create a fresh device budget through `startBlankBudget`: clear only guest-scoped storage and use zero/disabled defaults outside demo mode. Sample fixtures and demo defaults require an explicit sample action; Home uses Guest outside account mode and the profile's first name in account mode.

- App navigation maps Home to `/dashboard`, Analysis to `/analysis`, Reports to `/history`, and secondary screens to `/more`; keep `/expenses` as the full editable ledger so the compact tabs never remove existing tools.

- Category targets are month-keyed and mode-scoped: accounts use `category_monthly_targets`, while demo and guest targets use their separate device keys. The saved restaurant forecast belongs to the current `monthly_budgets` row in account mode.

- Monthly statement UI and downloads share `StatementData`; use its `sample` flag for sample filenames, PDF page labels and CSV `is_sample`, and never mark real account reports or scheduled emails as samples.

- Expense entry date parsing/labels live in `expense-entry-date.ts` and the above-orb picker reuses the shared Calendar; keep date-only values in the user's timezone to avoid day shifts.
- Voice parsing uses the server-only AI Gateway SDK with generated model contracts; keep explicit spoken dates separate from absent dates so the selected entry date is never overwritten by a default.

- Represent every application monetary value as safe integer paise; use `money.ts` at decimal input, Data API and display boundaries, and version local money keys so legacy rupees are never rescaled twice. This keeps calculations and duplicate comparisons exact without changing existing numeric(…,2) account values.
