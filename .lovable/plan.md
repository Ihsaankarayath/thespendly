# Add server-side rate limiting

## Goal

Protect costly and abuse-sensitive actions without slowing normal page browsing or blocking legitimate budgeting activity.

## Changes

1. **Create a persistent rate limiter**
   - Store short-lived request counters in Lovable Cloud so limits apply consistently across devices and server instances.
   - Use one atomic database function to check and increment a limit.
   - Keep the counter table private and periodically remove expired entries.

2. **Protect signed-in actions by account**
   - Limit AI Assistant questions to a reasonable burst and hourly allowance.
   - Limit manual weekly-summary emails.
   - Limit welcome-email trigger calls while preserving its existing one-email-only behavior.
   - Return a clear retry message when a limit is reached.

3. **Protect external server endpoints by network address**
   - Add a reusable server-side request limiter using trusted forwarding headers.
   - Apply strict limits to unauthorized monthly-report token attempts and transactional-email preview requests.
   - Preserve the monthly report's existing single-use token protection.

4. **Keep authentication protections layered**
   - Retain the existing resend cooldown in the interface and rely on Lovable Cloud Auth's server-side protections for direct sign-in, sign-up, OAuth, and verification requests.
   - Do not proxy passwords through a custom endpoint or store credential-attempt data in the app database.

## Technical details

- Rate-limit keys are one-way hashes; raw account IDs, email addresses, tokens, and network addresses are not stored.
- Counter updates are atomic to prevent concurrent requests bypassing a limit.
- Expired counters are removed opportunistically, avoiding a separate scheduled job.
- Limited raw HTTP responses use status `429` and include `Retry-After`.

## Verification

- Confirm ordinary requests below each threshold succeed.
- Repeatedly call protected actions and confirm excess attempts are rejected.
- Confirm a new window allows requests again and that unrelated users/addresses do not share a bucket.
- Run the app build and targeted database checks.