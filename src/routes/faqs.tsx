import { createFileRoute } from "@tanstack/react-router";

import { PageShell } from "../components/ui-kit";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../components/ui/accordion";

const FAQS = [
  {
    question: "What is Spendly?",
    answer:
      "Spendly is a budget planner. You add your income, track your expenses and set savings goals, so you always know how much you have left.",
  },
  {
    question: "Is Spendly free to use?",
    answer: "Yes, you can sign up and start tracking your budget for free.",
  },
  {
    question: "How do I sign up?",
    answer: "You can continue with Google or Apple, or sign up with your email and a password.",
  },
  {
    question: "Is my financial data private?",
    answer:
      "Yes. Your income, expenses, goals and history stay linked to your account and are only visible to you.",
  },
  {
    question: "Does Spendly connect to my bank account?",
    answer: "No. You add your income and expenses yourself, so nothing is pulled from your bank.",
  },
  {
    question: "Which currency does Spendly use?",
    answer: "Spendly uses Indian rupees (₹).",
  },
  {
    question: "How does the savings target work?",
    answer:
      "You set an amount you want to save. Spendly takes it into account when it shows what you have remaining.",
  },
  {
    question: "Can I use Spendly on my phone?",
    answer: "Yes, the website works on any phone, tablet or computer browser.",
  },
  {
    question: "What if I forget my password?",
    answer: (
      <>
        Email us at{" "}
        <a
          href="mailto:support@thespendly.com"
          className="text-primary underline underline-offset-4"
        >
          support@thespendly.com
        </a>{" "}
        and we will help you regain access.
      </>
    ),
  },
  {
    question: "How can I delete my account or contact support?",
    answer: (
      <>
        Get in touch at{" "}
        <a
          href="mailto:support@thespendly.com"
          className="text-primary underline underline-offset-4"
        >
          support@thespendly.com
        </a>{" "}
        and we will help you out.
      </>
    ),
  },
] as const;

export const Route = createFileRoute("/faqs")({
  head: () => ({
    meta: [
      { title: "Frequently Asked Questions - Spendly" },
      {
        name: "description",
        content:
          "Find quick answers about using Spendly, including accounts, privacy, budgeting, savings targets and support.",
      },
      { property: "og:title", content: "Frequently Asked Questions - Spendly" },
      {
        property: "og:description",
        content: "Quick answers about using Spendly.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://thespendly.com/faqs" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://thespendly.com/faqs" }],
  }),
  component: FaqsPage,
});

function FaqsPage() {
  return (
    <PageShell
      eyebrow="Help · FAQs"
      title="Frequently asked questions"
      lede="Quick answers about using Spendly."
    >
      <div className="max-w-4xl">
        <Accordion type="single" collapsible className="border-t border-border">
          {FAQS.map((faq, index) => (
            <AccordionItem key={faq.question} value={`question-${index + 1}`}>
              <AccordionTrigger className="gap-6 py-7 font-display text-left text-xl font-medium no-underline hover:text-primary hover:no-underline sm:text-2xl">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="max-w-3xl pb-7 font-serif text-lg leading-relaxed text-muted-foreground sm:text-xl">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-14 border-l-2 border-primary pl-5">
          <p className="label-mono text-muted-foreground">Still have a question?</p>
          <a
            href="mailto:support@thespendly.com"
            className="mt-3 inline-block font-display text-xl text-primary underline underline-offset-4 sm:text-2xl"
          >
            support@thespendly.com
          </a>
        </div>
      </div>
    </PageShell>
  );
}