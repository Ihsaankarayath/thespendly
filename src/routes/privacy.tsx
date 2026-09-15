import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "../components/legal-page";

const sections: LegalSection[] = [
  {
    title: "Information we collect",
    content: (
      <>
        <p>
          We collect the account details you provide, such as your name and email address, and the
          budgeting information you choose to enter, including income, expenses, categories,
          budgets, savings goals, recurring transactions and preferences.
        </p>
        <p>
          We may also receive basic technical information needed to operate and protect Spendly,
          such as device, browser, sign-in and error information.
        </p>
      </>
    ),
  },
  {
    title: "How we use your information",
    content: (
      <>
        <p>
          We use your information to provide and sync your budget, calculate summaries and goals,
          generate reports, answer requests made through the AI Assistant, send emails you request,
          maintain security and improve reliability.
        </p>
        <p>We do not sell your personal information.</p>
      </>
    ),
  },
  {
    title: "AI Assistant",
    content: (
      <p>
        When you use the AI Assistant, the budget context needed to answer your question is sent to
        our AI service provider. Do not include information in a prompt that you do not want
        processed for that response. AI answers are informational and may be inaccurate.
      </p>
    ),
  },
  {
    title: "Sharing and service providers",
    content: (
      <p>
        We share information only as needed with providers that support authentication, hosting,
        data storage, analytics, AI features and email delivery; to comply with law; to protect
        people or the service; or as part of a business transfer. These providers process data for
        the services they provide to us.
      </p>
    ),
  },
  {
    title: "Cookies and local storage",
    content: (
      <p>
        Spendly uses browser storage and similar technologies to keep you signed in, remember your
        theme and preferences, support guest budgeting and maintain essential service functions.
        Disabling these technologies may prevent parts of Spendly from working correctly.
      </p>
    ),
  },
  {
    title: "Retention and security",
    content: (
      <>
        <p>
          We retain information while your account is active and as reasonably needed to provide
          the service, meet legal obligations, resolve disputes and protect the service.
        </p>
        <p>
          We use reasonable safeguards designed to protect your information. No online service can
          guarantee absolute security, so keep your password confidential and notify us if you
          believe your account has been compromised.
        </p>
      </>
    ),
  },
  {
    title: "Your choices and rights",
    content: (
      <p>
        You can review and update profile and budget information within Spendly, change optional
        email and privacy preferences in Settings, and sign out at any time. Depending on where you
        live, you may also have rights to access, correct, delete, restrict or receive a copy of
        your personal information. Use the support channel made available through Spendly to make
        a privacy request.
      </p>
    ),
  },
  {
    title: "Children and changes",
    content: (
      <>
        <p>Spendly is not directed to children under 13, and we do not knowingly collect their data.</p>
        <p>
          We may update this policy as Spendly changes. We will post the revised policy here and
          update its effective date. Material changes may also be communicated within the service.
        </p>
      </>
    ),
  },
];

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Spendly" },
      {
        name: "description",
        content: "Read how Spendly collects, uses, protects and manages your account and budgeting information.",
      },
      { property: "og:title", content: "Privacy Policy — Spendly" },
      {
        property: "og:description",
        content: "How Spendly collects, uses, protects and manages your information.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.thespendly.com/privacy" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://www.thespendly.com/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal · Privacy"
      title="Privacy Policy"
      introduction="Your financial picture is personal. This policy explains what Spendly collects, why it is used and the choices available to you."
      sections={sections}
    />
  );
}