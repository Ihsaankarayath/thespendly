# Harden database access controls

## Audit conclusion

RLS is correctly enabled on all 9 public tables. The owner-scoped tables restrict reads and writes to the signed-in user's ID, default categories and income sources are read-only shared records, and no tables are anonymously readable. The current security scan has no persisted findings, and the database linter reports no issues.

The `welcome_emails` warning is expected: signed-in users can only read their own delivery record, while all writes are intentionally reserved for the trusted email service.

However, the overall data-access setup is not fully secure yet because the public monthly-report endpoint accepts the app's publishable key as authorization, then uses privileged database access that bypasses RLS. That key is inherently visible to website visitors, so it is not suitable as a secret.

## Changes

1. **Secure the monthly-report endpoint**
   - Replace publishable-key authorization with a dedicated, server-only random secret.
   - Compare credentials safely and reject missing or malformed requests before any privileged database read.
   - Keep the endpoint compatible with the existing monthly schedule, updating the scheduled request to use the dedicated secret.
   - Avoid returning recipient email addresses or internal delivery details in responses.

2. **Tighten database function permissions**
   - Explicitly remove anonymous execution from user-only functions that currently inherit default execution access.
   - Preserve authenticated access only where the function derives ownership from the signed-in user.
   - Keep scheduled maintenance functions service-only.

3. **Prevent cross-user reference injection**
   - Add database validation so a transaction or recurring transaction can reference only a shared default category/source or one owned by the same user.
   - Reject references to another user's custom category, subcategory, income source, or recurring transaction even if its ID is guessed.

4. **Verify isolation end to end**
   - Test as anonymous, User A, and User B against every owner-scoped table and user-callable function.
   - Confirm User A cannot read, update, delete, or reference User B's records.
   - Confirm shared defaults remain readable but cannot be modified by signed-in users.
   - Confirm the report endpoint rejects the public app key and accepts only the scheduled server credential.
   - Re-run the database linter and security scan.

## Technical notes

- Keep RLS enabled and preserve the existing `auth.uid()` ownership checks.
- The privileged email-log write path remains intentional and server-only.
- No unrelated security findings or product behavior will be changed.
