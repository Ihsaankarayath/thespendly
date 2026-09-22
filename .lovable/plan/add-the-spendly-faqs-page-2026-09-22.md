# Add the Spendly FAQs page

## Page

- Create a new public page at `/faqs` using the existing `PageShell`, header, footer, fonts, spacing, grid background, dark theme, and semantic color styles.
- Use the heading **Frequently asked questions** and introduction **Quick answers about using Spendly.**
- Add the ten supplied questions and answers in the existing accordion component, configured so only one answer is open at a time and open/close transitions remain smooth.
- Keep the layout narrow and readable on mobile and desktop.
- Add a closing **Still have a question?** prompt linking to `mailto:support@thespendly.com`.

## Content adjustments confirmed

- Keep the first answer neutral: “Spendly is a budget planner...” rather than describing it only as a student product.
- Change the password answer to direct users to `support@thespendly.com`, because the current sign-in page does not offer password reset.
- Use normal hyphens only and add no em dashes.

## Navigation and search visibility

- Add an **FAQs** link to the existing footer legal/support links without changing other navigation or pages.
- Add route-specific metadata: a unique title, description, Open Graph title/description/type, Twitter card, and canonical URL.
- Add `/faqs` to the existing generated sitemap at `https://thespendly.com/faqs`, with yearly change frequency and priority `0.7`.
- Keep `/faqs` crawlable in `robots.txt`; no additional allow rule is required because the current root allow rule already covers it.

## Verification

- Confirm `/faqs` renders with the shared header/footer and exact approved content.
- Test one-open-at-a-time accordion behavior, keyboard controls, smooth transitions, support email link, footer navigation, metadata, and mobile layout.
- Confirm the generated sitemap includes `/faqs` and still excludes authenticated, error, API, and internal routes.
