import { createServerFn } from "@tanstack/react-start";

export type BudgetSnapshot = {
  totalIncome: number;
  totalExpenses: number;
  remaining: number;
  savingsTarget: number;
  byCategory: { name: string; amount: number }[];
  expenses: { name: string; category: string; amount: number; date: string }[];
  goals: { name: string; target: number; saved: number; deadline: string }[];
  history: { month: string; budget: number; expenses: number }[];
  peerAverages?: { category: string; average: number; students: number }[];
};


export type AssistantInput = {
  question: string;
  snapshot: BudgetSnapshot;
  history: { role: "user" | "assistant"; content: string }[];
};

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((input: AssistantInput) => {
    if (!input?.question?.trim()) throw new Error("Question is required");
    return input;
  })
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI is not configured");

    const s = data.snapshot;
    const context = [
      `Total income this month: ₹${Math.round(s.totalIncome)}`,
      `Total expenses this month: ₹${Math.round(s.totalExpenses)}`,
      `Remaining balance: ₹${Math.round(s.remaining)}`,
      `Savings target: ₹${Math.round(s.savingsTarget)}`,
      `Spend by category: ${
        s.byCategory.map((c) => `${c.name} ₹${Math.round(c.amount)}`).join(", ") || "none"
      }`,
      `Recent transactions: ${
        s.expenses
          .slice(-40)
          .map((e) => `${e.date} ${e.category}/${e.name} ₹${Math.round(e.amount)}`)
          .join("; ") || "none"
      }`,
      `Savings goals: ${
        s.goals
          .map(
            (g) =>
              `${g.name} — saved ₹${Math.round(g.saved)} of ₹${Math.round(g.target)}${
                g.deadline ? ` by ${g.deadline}` : ""
              }`,
          )
          .join("; ") || "none"
      }`,
      `Monthly history: ${
        s.history
          .map((h) => `${h.month}: budget ₹${Math.round(h.budget)}, spent ₹${Math.round(h.expenses)}`)
          .join("; ") || "none"
      }`,
      `Anonymous peer averages this month (average spend per category across opted-in students, aggregate only): ${
        (s.peerAverages ?? [])
          .map(
            (p) =>
              `${p.category} ₹${Math.round(p.average)} (${p.students} students)`,
          )
          .join(", ") || "not available"
      }`,
    ].join("\n");


    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You are Spendly, a budgeting assistant for a student in Bangalore, India. " +
              "Answer ONLY using the user's real budget data below. Use ₹ and Indian number formatting. " +
              "Be concrete and numeric, keep answers under 120 words, and give practical next steps. " +
              "If the data does not contain the answer, say so plainly.\n\n" +
              `USER BUDGET DATA:\n${context}`,
          },
          ...data.history.slice(-8),
          { role: "user", content: data.question },
        ],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      if (response.status === 429) throw new Error("Too many requests — try again in a moment.");
      if (response.status === 402) throw new Error("AI credits exhausted for this workspace.");
      throw new Error(`AI request failed [${response.status}]: ${body}`);
    }

    const json = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    return { text: text || "I couldn't generate an answer for that. Try rephrasing." };
  });
