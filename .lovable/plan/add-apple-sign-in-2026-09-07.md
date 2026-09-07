# Add Apple sign-in

The auth page (`src/routes/auth.tsx`) already has "Continue with Google" via the managed OAuth flow. This adds Apple the same way.

## Steps

1. **Enable the Apple provider** with the social-login configuration tool (managed Apple auth — no Apple Developer account or manual setup needed).
2. **Add a "Continue with Apple" button** on the sign-in/sign-up page, directly beside the Google button, using `lovable.auth.signInWithOAuth("apple", { redirect_uri: window.location.origin })` with the same error handling as Google. Button styled to match the existing Google button (same size/shape; Apple glyph).
3. **Verify**: typecheck passes, auth page renders both buttons, and the Apple button triggers the OAuth flow.

No other pages or auth logic change — email/password and Google keep working as-is.
