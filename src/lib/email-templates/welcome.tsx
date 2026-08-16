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

interface WelcomeEmailProps {
  name?: string
  plannerUrl?: string
}

export function WelcomeEmail({
  name = 'there',
  plannerUrl = 'https://thespendly.com/planner',
}: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Plan your month before you spend it.</Preview>
      <Body style={body}>
        <Container style={container}>
          <Text style={eyebrow}>SPENDLY</Text>
          <Heading style={heading}>Welcome, {name}.</Heading>
          <Text style={paragraph}>
            Spendly is a budget planner built around one habit: decide where your money
            goes before the month starts.
          </Text>
          <Text style={paragraph}>
            Set this month&apos;s budget, log expenses as they happen, and watch your
            savings goals move.
          </Text>
          <Section style={{ margin: '36px 0' }}>
            <Link href={plannerUrl} style={button}>
              Set your budget &rarr;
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
const paragraph = { margin: '0 0 20px', fontSize: '16px' }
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
  component: WelcomeEmail,
  displayName: 'Welcome email',
  subject: (data: Record<string, any>) =>
    data?.name ? `Welcome to Spendly, ${data.name}.` : 'Welcome to Spendly.',
  previewData: { name: 'Ihsaan', plannerUrl: 'https://thespendly.com/planner' },
} satisfies TemplateEntry
