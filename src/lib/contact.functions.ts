import { createServerFn } from "@tanstack/react-start";

import { contactSchema } from "./contact-schema";

export const sendSupportMessage = createServerFn({ method: "POST" })
  .validator((input) => contactSchema.parse(input))
  .handler(async ({ data }) => {
    if (data.website) return { sent: true as const };

    const [{ getRequest }, { enforceRateLimit, requestAddress }] = await Promise.all([
      import("@tanstack/react-start/server"),
      import("@/lib/rate-limit.server"),
    ]);
    const request = getRequest();

    await Promise.all([
      enforceRateLimit(
        { name: "support-message-address", limit: 5, windowSeconds: 600 },
        requestAddress(request),
        "Too many support messages from this connection.",
      ),
      enforceRateLimit(
        { name: "support-message-email", limit: 3, windowSeconds: 3600 },
        // Scoped to the sender's connection so nobody can exhaust another person's address.
        `${requestAddress(request)}:${data.email.toLowerCase()}`,
        "Too many support messages from this email address.",
      ),
    ]);

    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const result = await sendTemplateEmail("support-message", "support@thespendly.com", {
      templateData: {
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
      },
      replyTo: data.email,
    });

    if (!result.sent) {
      throw new Error("Support messages cannot be delivered right now. Please try again later.");
    }

    return { sent: true as const };
  });