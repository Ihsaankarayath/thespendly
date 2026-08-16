import { sendTemplateEmail } from '@/lib/email-templates/send-email'

export type WelcomeEmailStatus = 'sent' | 'skipped' | 'suppressed' | 'failed' | 'already_sent'

/**
 * Sends the Welcome email once per user and records the outcome in
 * public.welcome_emails. Safe to call on every sign-in — the log row acts as
 * the idempotency guard.
 */
export async function sendWelcomeEmailOnce(params: {
  userId: string
  email: string | null | undefined
  name?: string | null
}): Promise<{ status: WelcomeEmailStatus }> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')

  const { data: existing } = await supabaseAdmin
    .from('welcome_emails')
    .select('status')
    .eq('user_id', params.userId)
    .maybeSingle()

  if (existing && existing.status !== 'failed') {
    return { status: 'already_sent' }
  }

  const email = params.email?.trim()
  if (!email) {
    return { status: 'skipped' }
  }

  // Claim the send before attempting it, so concurrent calls don't double-send.
  await supabaseAdmin.from('welcome_emails').upsert(
    {
      user_id: params.userId,
      email,
      status: 'pending',
      error: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )

  try {
    const result = await sendTemplateEmail('welcome', email, {
      templateData: { name: params.name || email.split('@')[0] },
      idempotencyKey: `welcome-${params.userId}`,
    })

    const status: WelcomeEmailStatus = result.sent ? 'sent' : 'suppressed'
    await supabaseAdmin
      .from('welcome_emails')
      .update({
        status,
        sent_at: result.sent ? new Date().toISOString() : null,
        error: result.sent ? null : 'recipient_suppressed',
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', params.userId)

    return { status }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('welcome email send failed', params.userId, message)
    await supabaseAdmin
      .from('welcome_emails')
      .update({ status: 'failed', error: message.slice(0, 500), updated_at: new Date().toISOString() })
      .eq('user_id', params.userId)
    return { status: 'failed' }
  }
}
