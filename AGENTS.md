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
