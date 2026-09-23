# Add the Spendly support inbox

## Page and navigation
- Add a public `/contact` page using the existing Spendly header, footer, typography, spacing, dark theme, and mint accent.
- Provide a focused support form for name, email, subject, and message, with clear success and error states.
- Replace the FAQ support email links with links to the new contact page, and add Contact beside FAQs in the footer.

## Message delivery
- Deliver each valid submission to `support@thespendly.com` through Spendly's existing managed email setup.
- Format the notification as a branded, readable email that includes the sender details and message, with Reply-To set to the visitor's address.
- Validate and limit every field on both the page and server, reject malformed submissions, and rate-limit by visitor address and email to reduce abuse.

## Search visibility and verification
- Add unique Contact page metadata and include `/contact` in the public sitemap.
- Verify form validation, successful delivery handoff, rate-limit handling, FAQ/footer links, metadata, and desktop/mobile layout.
- Email sending depends on the existing verified sender domain's delivery path being available; the page will show a safe error if delivery is temporarily unavailable.
