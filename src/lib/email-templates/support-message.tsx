import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";

import type { TemplateEntry } from "./registry";

interface SupportMessageEmailProps {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export function SupportMessageEmail({
  name = "Spendly visitor",
  email = "No email supplied",
  subject = "Support request",
  message = "No message supplied.",
}: SupportMessageEmailProps) {
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>New Spendly support request from {name}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Text style={eyebrow}>SPENDLY SUPPORT</Text>
          <Heading style={heading}>{subject}</Heading>
          <Section style={senderPanel}>
            <Text style={label}>FROM</Text>
            <Text style={sender}>{name}</Text>
            <Text style={emailText}>{email}</Text>
          </Section>
          <Text style={label}>MESSAGE</Text>
          <Text style={messageText}>{message}</Text>
          <Text style={footer}>Reply to this email to respond directly to {name}.</Text>
        </Container>
      </Body>
    </Html>
  );
}

const body = { margin: 0, padding: 0, backgroundColor: "#ffffff" };
const container = {
  maxWidth: "580px",
  margin: "0 auto",
  padding: "52px 30px",
  fontFamily: "Helvetica, Arial, sans-serif",
  color: "#14181a",
  lineHeight: "1.65",
};
const eyebrow = {
  margin: "0 0 24px",
  color: "#059669",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.16em",
};
const heading = { margin: "0 0 28px", fontSize: "26px", lineHeight: "1.25", fontWeight: 700 };
const senderPanel = {
  margin: "0 0 30px",
  padding: "20px",
  borderLeft: "3px solid #34D399",
  backgroundColor: "#f3f7f5",
};
const label = {
  margin: "0 0 8px",
  color: "#66716d",
  fontSize: "10px",
  fontWeight: 700,
  letterSpacing: "0.14em",
};
const sender = { margin: 0, fontSize: "16px", fontWeight: 700 };
const emailText = { margin: "4px 0 0", color: "#4b5652", fontSize: "14px" };
const messageText = {
  margin: 0,
  color: "#202724",
  fontSize: "16px",
  lineHeight: "1.75",
  whiteSpace: "pre-wrap" as const,
};
const footer = {
  margin: "36px 0 0",
  paddingTop: "18px",
  borderTop: "1px solid #dbe3df",
  color: "#66716d",
  fontSize: "13px",
};

export const template = {
  component: SupportMessageEmail,
  displayName: "Support message",
  subject: (data: Record<string, any>) =>
    `Support: ${typeof data.subject === "string" ? data.subject : "New request"}`,
  previewData: {
    name: "A Spendly user",
    email: "user@example.com",
    subject: "Help with my monthly budget",
    message: "I have a question about updating my monthly budget.",
  },
  to: "support@thespendly.com",
} satisfies TemplateEntry;