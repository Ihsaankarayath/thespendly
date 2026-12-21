import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CATEGORIES } from "@/lib/categories";
import { expenseEntryDate } from "@/lib/expense-entry-date";
import { isValidTimeZone, todayIn } from "@/lib/timezone";
import { parseMoneyInput } from "@/lib/money";

export type VoiceParse = {
  transcript: string;
  language: string | null;
  /** Whole paise after validating the model's decimal rupee string. */
  amount: number | null;
  category: string | null;
  subcategory: string | null;
  confidence: number;
  message: string | null;
  date: string | null;
};

const inputSchema = z
  .object({
    // Base64 16 kHz mono WAV; 12 s is ~384 KB raw, ~512 KB base64.
    audio: z.string().max(900_000).optional(),
    text: z.string().trim().min(1).max(300).optional(),
    timezone: z.string().max(100).refine(isValidTimeZone, "Invalid timezone"),
  })
  .strict()
  .refine((v) => !!v.audio !== !!v.text, "Send audio or text");

const categoryList = Object.entries(CATEGORIES)
  .map(([c, subs]) => `${c}: ${subs.join(", ")}`)
  .join("\n");

const INSTRUCTION =
  "The user says one expense in any language or a mix of languages. Detect the language automatically. " +
  "Return JSON only with: transcript, language (name of the language you heard, or null if you can't tell), " +
  "amount (decimal STRING in Indian rupees with at most seven digits before the decimal and two after it, or null), category (exactly one name from the list below, or null), " +
  "Understand '80 rupees 50 paise' as amount \"80.50\" and 'eighty point five' as \"80.50\". Never round away paise. " +
  "subcategory (exactly one from that category's list, or General if unsure, or null if category is null), " +
  "confidence (0 to 1), message, date. Date must be YYYY-MM-DD ONLY if the speaker explicitly mentions a date, otherwise null. " +
  "Resolve yesterday and other relative dates against the local current date supplied below. " +
  "For an incomplete date like 'on the 5th', choose the most recent matching day on or before today, using the previous month if needed. " +
  "Do not infer a date from an amount. Never change or omit the amount because a date was mentioned. " +
  "Understand Malayalam, Arabic, Hindi, Kannada, Tamil and other digits and number words. " +
  "Always return category and subcategory using the exact English names from the list. " +
  "If you understood the speech but not the amount or the category, return null for the missing one and keep the other. " +
  "Then set message to ONE short, simple sentence, in the language the user spoke, telling them what is missing. " +
  "If you can't tell the language, write message in English. If everything was understood, message is null.\n\nCATEGORIES:\n" +
  categoryList;

const nullable = (type: string) => ({ type: [type, "null"] });

export const parseExpenseVoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }): Promise<VoiceParse> => {
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit(
      { name: "voice-expense-day", limit: 30, windowSeconds: 86_400 },
      context.userId,
      "You've reached today's voice limit.",
    );

    const { streamChatCompletion, GatewayError } = await import("@lovable.dev/ai-gateway");
    const today = todayIn(data.timezone);
    let raw = "";
    // Audio is only forwarded to the model, never stored.
    try {
      const stream = await streamChatCompletion({
        model: "google/gemini-3.8-flash",
        messages: [
          { role: "system", content: `${INSTRUCTION}\nLocal current date: ${today}.` },
          { role: "user", content: data.audio ? [
            { type: "text", text: "Here is the spoken expense." },
            { type: "input_audio", input_audio: { data: data.audio, format: "wav" } },
          ] : `Typed instead of spoken: ${data.text}` },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "expense",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["transcript", "language", "amount", "category", "subcategory", "confidence", "message", "date"],
              properties: {
                transcript: { type: "string" },
                language: nullable("string"),
                amount: nullable("string"),
                category: nullable("string"),
                subcategory: nullable("string"),
                confidence: { type: "number" },
                message: nullable("string"),
                date: nullable("string"),
              },
            },
          },
        },
      });
      for await (const event of stream) {
        if ("choices" in event) raw += event.choices?.[0]?.delta?.content ?? "";
      }
    } catch (error) {
      console.error("[voice] AI request failed", error instanceof GatewayError ? { code: error.code, ids: error.ids } : error);
      if (error instanceof GatewayError && error.httpStatus === 429) throw new Error("Too many requests. Try again in a moment.");
      throw new Error("Couldn't understand that right now.");
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw.replace(/^```(?:json)?|```$/g, "").trim());
    } catch {
      throw new Error("Couldn't understand that right now.");
    }

    // Never trust model output: snap names to the app's own list.
    const category =
      typeof parsed["category"] === "string" && parsed["category"] in CATEGORIES
        ? (parsed["category"] as string)
        : null;
    const subs = category ? (CATEGORIES[category] ?? []) : [];
    const subcategory = category
      ? subs.includes(parsed["subcategory"] as string)
        ? (parsed["subcategory"] as string)
        : "General"
      : null;
    const amt = typeof parsed["amount"] === "string" ? parseMoneyInput(parsed["amount"]) : null;
    const amount = amt !== null && amt > 0 ? amt : null;
    const conf = Number(parsed["confidence"]);
    const str = (k: string) => (typeof parsed[k] === "string" && parsed[k] ? (parsed[k] as string).slice(0, 300) : null);
    const spokenDate = str("date");
    const date = spokenDate && expenseEntryDate(spokenDate) ? spokenDate : null;

    return {
      transcript: str("transcript") ?? data.text ?? "",
      language: str("language"),
      amount,
      category,
      subcategory,
      confidence: Number.isFinite(conf) ? Math.min(1, Math.max(0, conf)) : 0,
      message: str("message"),
      date,
    };
  });
