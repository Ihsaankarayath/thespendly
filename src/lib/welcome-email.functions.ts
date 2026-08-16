import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

/**
 * Fires the Welcome email for the signed-in user the first time it's called,
 * and logs the outcome per user. Idempotent.
 */
export const sendWelcomeEmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { sendWelcomeEmailOnce } = await import('@/lib/welcome-email.server')
    const claims = context.claims as { email?: string; user_metadata?: { name?: string } } | undefined
    return sendWelcomeEmailOnce({
      userId: context.userId,
      email: claims?.email ?? null,
      name: claims?.user_metadata?.name ?? null,
    })
  })
