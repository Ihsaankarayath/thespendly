# Spendly error pages

## What will be built
- Add one shared Spendly error-page design using the existing header, footer, grid background, typography, mint accent, spacing, and dark-theme tokens.
- Add dedicated routes for 400, 401, 403, 408, 429, 500, 502, 503, and 504 under `/error/<code>`.
- Show the requested status code, friendly title, exact plain-language message, and a Home action on every page.
- Add Sign in on 401. Add Try again on retryable pages (408, 429, 500, 502, 503, and 504).
- Replace the current unmatched-page screen with the shared 404 design so broken and mistyped URLs land there automatically.
- Use the shared design for router errors as well, with retry behavior that reloads route data before resetting the error state.

## Technical details
- Create a reusable error-page component and a small typed content map so layout and copy remain consistent.
- Register a router-level default error component while retaining the root not-found boundary required by TanStack Router.
- Give every new error route unique Spendly metadata: title, description, Open Graph title/description/type, and Twitter card.
- Keep the emergency server-rendering fallback self-contained, since it runs only when the React application cannot render.
- Do not add em dashes.

## Verification
- Open every `/error/<code>` route and confirm its code, copy, actions, header, and footer.
- Test an unknown URL to confirm it automatically renders the 404 page.
- Check desktop and mobile widths for readable spacing and no overlap.
- Confirm the project build succeeds.
