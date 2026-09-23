import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";

import { PageShell } from "../components/ui-kit";
import { Button } from "../components/ui/button";
import { contactSchema, type ContactInput } from "../lib/contact-schema";
import { sendSupportMessage } from "../lib/contact.functions";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Support - Spendly" },
      {
        name: "description",
        content: "Send a question to Spendly support and get help with your account or budget planner.",
      },
      { property: "og:title", content: "Contact Support - Spendly" },
      {
        property: "og:description",
        content: "Send your question directly to Spendly support.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.thespendly.com/contact" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://www.thespendly.com/contact" }],
  }),
  component: ContactPage,
});

const EMPTY_FORM: ContactInput = {
  name: "",
  email: "",
  subject: "",
  message: "",
  website: "",
};

type FormErrors = Partial<Record<keyof ContactInput | "form", string>>;

function ContactPage() {
  const sendMessage = useServerFn(sendSupportMessage);
  const [form, setForm] = useState<ContactInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const update = (field: keyof ContactInput, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;

    const result = contactSchema.safeParse(form);
    if (!result.success) {
      const nextErrors: FormErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !nextErrors[field as keyof ContactInput]) {
          nextErrors[field as keyof ContactInput] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setSending(true);
    setErrors({});
    try {
      await sendMessage({ data: result.data });
      setForm(EMPTY_FORM);
      setSent(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Your message could not be sent.";
      setErrors({
        form: message.includes("Too many")
          ? message
          : "Your message could not be sent right now. Please try again later.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <PageShell
      eyebrow="Help · Contact"
      title="How can we help?"
      lede="Send your question to the Spendly team. We will reply to the email address you provide."
    >
      <div className="max-w-3xl">
        {sent ? (
          <section aria-live="polite" className="border-l-2 border-primary bg-card px-6 py-8 sm:px-8">
            <p className="label-mono text-primary">Message sent</p>
            <h2 className="mt-4 font-display text-3xl font-bold">Your question is in our inbox.</h2>
            <p className="mt-4 font-serif text-lg leading-relaxed text-muted-foreground">
              Thanks for getting in touch. We will reply as soon as we can.
            </p>
            <Button variant="outline" className="mt-7" onClick={() => setSent(false)}>
              Send another message
            </Button>
          </section>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-7" aria-label="Contact support">
            <div className="grid gap-7 sm:grid-cols-2">
              <ContactField
                id="contact-name"
                label="Name"
                autoComplete="name"
                value={form.name}
                error={errors.name}
                maxLength={80}
                onChange={(value) => update("name", value)}
              />
              <ContactField
                id="contact-email"
                label="Email"
                type="email"
                autoComplete="email"
                value={form.email}
                error={errors.email}
                maxLength={254}
                onChange={(value) => update("email", value)}
              />
            </div>
            <ContactField
              id="contact-subject"
              label="Subject"
              value={form.subject}
              error={errors.subject}
              maxLength={120}
              onChange={(value) => update("subject", value)}
            />
            <label className="block" htmlFor="contact-message">
              <span className="label-mono text-muted-foreground">Message</span>
              <textarea
                id="contact-message"
                value={form.message}
                maxLength={3000}
                rows={8}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? "contact-message-error" : undefined}
                onChange={(event) => update("message", event.target.value)}
                className="mt-3 w-full resize-y border border-border bg-secondary px-4 py-3 font-display text-base leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-primary"
                placeholder="Tell us what you need help with"
              />
              {errors.message && (
                <span id="contact-message-error" className="mt-2 block font-mono text-xs text-destructive">
                  {errors.message}
                </span>
              )}
            </label>
            <label className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
              Website
              <input
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(event) => update("website", event.target.value)}
              />
            </label>
            {errors.form && (
              <p role="alert" className="border-l-2 border-destructive pl-4 font-mono text-xs leading-relaxed text-destructive">
                {errors.form}
              </p>
            )}
            <Button type="submit" size="lg" disabled={sending} className="font-mono text-xs uppercase">
              <Send aria-hidden="true" />
              {sending ? "Sending..." : "Send message"}
            </Button>
          </form>
        )}
      </div>
    </PageShell>
  );
}

function ContactField({
  id,
  label,
  error,
  onChange,
  ...inputProps
}: {
  id: string;
  label: string;
  error?: string;
  onChange: (value: string) => void;
  value: string;
  type?: string;
  autoComplete?: string;
  maxLength: number;
}) {
  const errorId = `${id}-error`;
  return (
    <label className="block" htmlFor={id}>
      <span className="label-mono text-muted-foreground">{label}</span>
      <input
        {...inputProps}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="mt-3 w-full border border-border bg-secondary px-4 py-3 font-display text-base text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-primary"
      />
      {error && (
        <span id={errorId} className="mt-2 block font-mono text-xs text-destructive">
          {error}
        </span>
      )}
    </label>
  );
}