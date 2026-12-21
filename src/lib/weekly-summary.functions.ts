import { rupeesToPaise } from './money'
import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

function fmt(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/**
 * Sends the signed-in user a weekly budget summary (income, expenses,
 * net saved, savings-goal progress) for the last 7 days.
 */
export const sendWeeklySummaryEmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { enforceRateLimit } = await import('@/lib/rate-limit.server')
    await enforceRateLimit(
      { name: 'weekly-summary-email', limit: 1, windowSeconds: 3600 },
      context.userId,
      'A weekly summary was already requested recently.',
    )

    const { sendTemplateEmail } = await import('@/lib/email-templates/send-email')
    const supabase = context.supabase
    const claims = context.claims as
      | { email?: string; user_metadata?: { name?: string } }
      | undefined
    const email = claims?.email?.trim()
    if (!email) return { sent: false as const, reason: 'no_email' as const }

    const end = new Date()
    const start = new Date(end.getTime() - 6 * 24 * 60 * 60 * 1000)
    const iso = (d: Date) => d.toISOString().slice(0, 10)

    const [{ data: txns }, { data: goals }] = await Promise.all([
      supabase
        .from('transactions')
        .select('amount, type, occurred_on')
        .gte('occurred_on', iso(start))
        .lte('occurred_on', iso(end)),
      supabase.from('savings_goals').select('name, saved_amount, target_amount'),
    ])

    let income = 0
    let expenses = 0
    for (const t of txns ?? []) {
      const amount = rupeesToPaise(t.amount) || 0
      if (t.type === 'income') income += amount
      else expenses += amount
    }

    const rangeLabel = `${fmt(start)} – ${fmt(end)}`

    const result = await sendTemplateEmail('weekly-summary', email, {
      templateData: {
        name: claims?.user_metadata?.name || email.split('@')[0],
        rangeLabel,
        income,
        expenses,
        saved: income - expenses,
        goals: (goals ?? []).map((g) => ({
          name: g.name,
          saved: rupeesToPaise(g.saved_amount) || 0,
          target: rupeesToPaise(g.target_amount) || 0,
        })),
        dashboardUrl: 'https://thespendly.com/dashboard',
      },
      idempotencyKey: `weekly-summary-${context.userId}-${iso(start)}-${iso(end)}`,
    })

    if (!result.sent) return { sent: false as const, reason: result.reason }
    return { sent: true as const, email, rangeLabel }
  })
