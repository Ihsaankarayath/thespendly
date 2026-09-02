import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import * as React from 'react'
import type { TemplateEntry } from './registry'

export interface WeeklySummaryGoal {
  name: string
  saved: number
  target: number
}

export interface WeeklySummaryProps {
  name?: string
  rangeLabel?: string
  income?: number
  expenses?: number
  saved?: number
  goals?: WeeklySummaryGoal[]
  dashboardUrl?: string
}

function inr(n: number) {
  return `₹${Math.round(n || 0).toLocaleString('en-IN')}`
}

export function WeeklySummaryEmail({
  name = 'there',
  rangeLabel = 'the last 7 days',
  income = 0,
  expenses = 0,
  saved = 0,
  goals = [],
  dashboardUrl = 'https://thespendly.com/dashboard',
}: WeeklySummaryProps) {
  return (
    <Html>
      <Head />
      <Preview>Your week in numbers: {inr(expenses)} spent.</Preview>
      <Body style={body}>
        <Container style={container}>
          <Text style={eyebrow}>SPENDLY</Text>
          <Heading style={heading}>Your week, {name}.</Heading>
          <Text style={paragraph}>Here&apos;s {rangeLabel} at a glance.</Text>

          <Section style={block}>
            <Text style={rowLabel}>Income</Text>
            <Text style={rowValue}>{inr(income)}</Text>
          </Section>
          <Section style={block}>
            <Text style={rowLabel}>Expenses</Text>
            <Text style={rowValue}>{inr(expenses)}</Text>
          </Section>
          <Section style={block}>
            <Text style={rowLabel}>Net saved</Text>
            <Text style={{ ...rowValue, color: saved >= 0 ? '#0f8f68' : '#b04141' }}>
              {inr(saved)}
            </Text>
          </Section>

          {goals.length > 0 && (
            <Section style={{ marginTop: '28px' }}>
              <Text style={rowLabel}>Savings goals</Text>
              {goals.map((g) => (
                <Text key={g.name} style={goalLine}>
                  {g.name} — {inr(g.saved)} of {inr(g.target)}
                  {g.target > 0 ? ` (${Math.min(100, Math.round((g.saved / g.target) * 100))}%)` : ''}
                </Text>
              ))}
            </Section>
          )}

          <Section style={{ margin: '36px 0' }}>
            <Link href={dashboardUrl} style={button}>
              Open your dashboard &rarr;
            </Link>
          </Section>
          <Text style={footer}>&mdash;</Text>
          <Text style={footer}>Spendly</Text>
        </Container>
      </Body>
    </Html>
  )
}

const body = { margin: 0, padding: 0, backgroundColor: '#ffffff' }
const container = {
  maxWidth: '520px',
  margin: '0 auto',
  padding: '56px 32px',
  fontFamily: 'Helvetica, Arial, sans-serif',
  color: '#14181a',
  lineHeight: '1.7',
}
const eyebrow = {
  margin: '0 0 32px',
  fontSize: '11px',
  letterSpacing: '0.18em',
  color: '#8a9090',
}
const heading = { margin: '0 0 24px', fontSize: '24px', fontWeight: 700 }
const paragraph = { margin: '0 0 28px', fontSize: '16px' }
const block = { borderTop: '1px solid #e6e9e9', padding: '14px 0' }
const rowLabel = {
  margin: 0,
  fontSize: '11px',
  letterSpacing: '0.16em',
  textTransform: 'uppercase' as const,
  color: '#8a9090',
}
const rowValue = { margin: '4px 0 0', fontSize: '22px', fontWeight: 700 }
const goalLine = { margin: '8px 0 0', fontSize: '15px' }
const button = {
  display: 'inline-block',
  padding: '12px 22px',
  border: '1px solid #34D399',
  borderRadius: '999px',
  color: '#14181a',
  textDecoration: 'none',
  fontSize: '14px',
}
const footer = { margin: '0 0 8px', fontSize: '14px', color: '#8a9090' }

export const template = {
  component: WeeklySummaryEmail,
  displayName: 'Weekly budget summary',
  subject: (data: Record<string, any>) =>
    `Your weekly Spendly summary${data?.rangeLabel ? ` — ${data.rangeLabel}` : ''}`,
  previewData: {
    name: 'Ihsaan',
    rangeLabel: '26 Aug – 2 Sep',
    income: 25000,
    expenses: 8400,
    saved: 16600,
    goals: [{ name: 'iPad', saved: 12000, target: 60000 }],
  },
} satisfies TemplateEntry
