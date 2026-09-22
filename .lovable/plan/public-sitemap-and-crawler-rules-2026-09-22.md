# Public sitemap and crawler rules

## Route inventory found

| Route | Purpose | Sitemap decision |
| --- | --- | --- |
| `/` | Public homepage | Include |
| `/privacy` | Public Privacy Policy | Include |
| `/terms` | Public Terms & Conditions | Include |
| `/auth` | Sign in and sign up | Exclude |
| `/planner` | Budget planner | Exclude |
| `/expenses` | Expense management | Exclude |
| `/goals` | Savings goals | Exclude |
| `/dashboard` | Budget dashboard | Exclude |
| `/history` | Monthly history | Exclude |
| `/assistant` | AI budget assistant | Exclude |
| `/profile` | User profile | Exclude |
| `/settings` | Account and app settings | Exclude |
| `/statement/$month` | User-specific monthly statement | Exclude |
| `/error/$code` | Error pages for supported status codes | Exclude |
| unmatched URLs | Default 404 page | Exclude |
| `/sitemap.xml` | Sitemap endpoint | Exclude from itself |
| `/api/public/hooks/monthly-report` | Protected automation endpoint, not a page | Exclude |
| `/lovable/email/transactional/preview` | Internal email preview endpoint | Exclude |

There is no FAQs route in the current project, so no FAQ URL will be invented or included.

## Changes

1. Keep the existing generated `/sitemap.xml` endpoint, as selected, rather than creating a conflicting static file.
2. Replace its current entries with only:
   - `https://thespendly.com/` - weekly, priority `1.0`
   - `https://thespendly.com/privacy` - yearly, priority `0.6`
   - `https://thespendly.com/terms` - yearly, priority `0.6`
3. Keep `<lastmod>` omitted because the project has no authoritative page-specific modification dates.
4. Update `public/robots.txt` to allow public crawling, point to `https://thespendly.com/sitemap.xml`, and disallow account, financial, statement, error, API, and internal preview paths.
5. Verify the generated XML follows the sitemap protocol and that the crawler rules contain the final custom-domain URL.

## Technical details

The crawler exclusions will cover `/auth`, `/planner`, `/expenses`, `/goals`, `/dashboard`, `/history`, `/assistant`, `/profile`, `/settings`, `/statement/`, `/error/`, `/api/`, and `/lovable/`. The sitemap route remains dynamic and will continue to be served at the standard public URL.
