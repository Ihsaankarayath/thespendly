import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CATEGORIES } from "@/lib/categories";

export type VoiceParse = {
  transcript: string;
  language: string | null;
  amount: number | null;
  category: string | null;
  subcategory: string | null;
  confidence: number;
  message: string | null;
};

const inputSchema = z
  .object({
    // Base64 16 kHz mono WAV; 12 s is ~384 KB raw, ~512 KB base64.
    audio: z.string().max(900_000).optional(),
    text: z.string().trim().min(1).max(300).optional(),
  })
  .strict()
  .refine((v) => !!v.audio !== !!v.text, "Send audio or text");

const categoryList = Object.entries(CATEGORIES)
  .map(([c, subs]) => `${c}: ${subs.join(", ")}`)
  .join("\n");

const INSTRUCTION =
  "The user says one expense in any language or a mix of languages. Detect the language automatically. " +
  "Return JSON only with: transcript, language (name of the language you heard, or null if you can't tell), " +
  "amount (number in Indian rupees, or null), category (exactly one name from the list below, or null), " +
  "subcategory (exactly one from that category's list, or General if unsure, or null if category is null), " +
  "confidence (0 to 1), message. Understand Malayalam, Arabic, Hindi, Kannada, Tamil and other digits and number words. " +
  "Always return category and subcategory using the exact English names from the list. " +
  "If you understood the speech but not the amount or the category, return null for the missing one and keep the other. " +
  "Then set message to ONE short, simple sentence, in the language the user spoke, telling them what is missing. " +
  "If you can't tell the language, write message in English. If everything was understood, message is null.\n\nCATEGORIES:\n" +
  categoryList;

const nullable = (type: string) => ({ type: [type, "null"] });

export const parseExpenseVoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }): Promise<VoiceParse> => {
    const { enforceRateLimit } = await import("@/lib/rate-limit.server");
    await enforceRateLimit(
      { name: "voice-expense-day", limit: 30, windowSeconds: 86_400 },
      context.userId,
      "You've reached today's voice limit.",
    );

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("Voice entry is not available right now.");

    const userContent = data.audio
      ? [
          { type: "text", text: "Here is the spoken expense." },
          { type: "input_audio", input_audio: { data: data.audio, format: "wav" } },
        ]
      : `Typed instead of spoken: ${data.text}`;

    // Audio is only forwarded to the model, never stored.
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "google/gemini-3.8-flash",
        messages: [
          { role: "system", content: INSTRUCTION },
          { role: "user", content: userContent },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "expense",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["transcript", "language", "amount", "category", "subcategory", "confidence", "message"],
              properties: {
                transcript: { type: "string" },
                language: nullable("string"),
                amount: nullable("number"),
                category: nullable("string"),
                subcategory: nullable("string"),
                confidence: { type: "number" },
                message: nullable("string"),
              },
            },
          },
        },
      }),
    });

    if (!response.ok) {
      console.error("[voice] AI request failed", response.status, await response.text());
      if (response.status === 429) throw new Error("Too many requests. Try again in a moment.");
      throw new Error("Couldn't understand that right now.");
    }
    const json = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = json.choices?.[0]?.message?.content ?? "";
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
    const amt = Number(parsed["amount"]);
    const amount = parsed["amount"] != null && Number.isFinite(amt) && amt > 0 ? Math.round(amt * 100) / 100 : null;
    const conf = Number(parsed["confidence"]);
    const str = (k: string) => (typeof parsed[k] === "string" && parsed[k] ? (parsed[k] as string).slice(0, 300) : null);

    return {
      transcript: str("transcript") ?? data.text ?? "",
      language: str("language"),
      amount,
      category,
      subcategory,
      confidence: Number.isFinite(conf) ? Math.min(1, Math.max(0, conf)) : 0,
      message: str("message"),
    };
  });
