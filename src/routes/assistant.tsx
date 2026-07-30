import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { PageShell, Card, ActionButton } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";
import { askAssistant } from "../lib/assistant.functions";


export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Budget Assistant — Spendly" },
      {
        name: "description",
        content:
          "Ask about your own budget: where you overspend, how much to save each month for a goal, and a category-by-category plan for your allowance.",
      },
      { property: "og:title", content: "AI Budget Assistant — Spendly" },
      {
        property: "og:description",
        content: "An assistant that answers with your actual numbers, not generic money advice.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Assistant,
});

const PROMPTS = [
  "Which category am I spending the most on?",
  "I'm overspending on food.",
  "I only have ₹3,000 left for the month.",
  "I want to save ₹50,000 in one year.",
  "Create a monthly budget for ₹20,000 in Koramangala.",
];

type Msg = { role: "you" | "spendly"; text: string };

function Assistant() {
  const { byCategory, totalExpenses, totalIncome, remaining } = useBudget();
  const [input, setInput] = useState("");
  const [thread, setThread] = useState<Msg[]>([
    {
      role: "spendly",
      text: "I can see this month's budget. Ask me where the money is going, or what to cut.",
    },
  ]);

  const answer = (q: string): string => {
    const l = q.toLowerCase();
    const top = [...byCategory].sort((a, b) => b.amount - a.amount)[0];

    if (l.includes("most") || l.includes("highest")) {
      if (!top) return "No expenses recorded yet — add a few and ask me again.";
      const pct = totalExpenses ? Math.round((top.amount / totalExpenses) * 100) : 0;
      return `${top.name} is your biggest line at ${inr(top.amount)} — ${pct}% of everything you spent this month.`;
    }
    if (l.includes("food") || l.includes("overspend")) {
      const food = byCategory.find((c) => c.name === "Food");
      return `Food is at ${inr(food?.amount ?? 0)}. Plan meals weekly, cook twice a week, use mess for at least 20 meals, and cap daily food spend at ₹150. That typically saves ₹900–₹1,400 a month.`;
    }
    const saveYear = l.match(/save\s*₹?\s*([\d,]+)/);
    if (saveYear) {
      const amount = Number(saveYear[1].replace(/,/g, ""));
      if (amount)
        return `To save ${inr(amount)} in a year you need ${inr(amount / 12)} a month. Right now you're keeping ${inr(remaining)} — ${
          remaining >= amount / 12 ? "you're already on pace." : `find ${inr(amount / 12 - remaining)} more, most easily from Food and Entertainment.`
        }`;
    }
    const left = l.match(/(?:only have|left)[^\d]*([\d,]+)/);
    if (left) {
      const amount = Number(left[1].replace(/,/g, ""));
      return `With ${inr(amount)} left: cut restaurant visits, take BMTC instead of autos, and pause shopping. Cap daily spend at ${inr(amount / 15)}. Estimated saving: ${inr(Math.round(amount * 0.4))}.`;
    }
    const budget = l.match(/([\d,]{4,})/);
    if (l.includes("budget") || l.includes("plan")) {
      const base = budget ? Number(budget[1].replace(/,/g, "")) : totalIncome;
      const split: [string, number][] = [
        ["Rent", 0.4],
        ["Food", 0.225],
        ["Transport", 0.06],
        ["Internet & bills", 0.025],
        ["Shopping", 0.1],
        ["Emergency", 0.05],
        ["Savings", 0.14],
      ];
      return `For ${inr(base)} a month:\n${split
        .map(([k, v]) => `• ${k} — ${inr(base * v)}`)
        .join("\n")}`;
    }
    return `This month you've spent ${inr(totalExpenses)} of ${inr(totalIncome)}, leaving ${inr(remaining)}. Ask me about a category, a savings goal, or a plan for a specific allowance.`;
  };

  const send = (text: string) => {
    if (!text.trim()) return;
    setThread((t) => [...t, { role: "you", text }, { role: "spendly", text: answer(text) }]);
    setInput("");
  };

  return (
    <PageShell
      eyebrow="06 — AI Budget Assistant"
      title="Ask your own money."
      lede="Not another chatbot. It reads the budget you built on this device and answers with your figures."
    >
      <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="flex min-h-[32rem] flex-col">
          <div className="flex-1 space-y-6">
            {thread.map((m, i) => (
              <div key={i} className={m.role === "you" ? "text-right" : ""}>
                <p className="label-mono text-muted-foreground">{m.role}</p>
                <p
                  className={`mt-2 font-serif text-xl leading-relaxed whitespace-pre-line ${
                    m.role === "spendly" ? "text-foreground" : "text-primary"
                  }`}
                >
                  {m.text}
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="mt-8 grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-t border-border pt-6"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your budget…"
              className="min-w-0 border border-border bg-secondary px-4 py-3 font-display outline-none focus:border-primary"
            />
            <ActionButton type="submit">Ask</ActionButton>
          </form>
        </Card>

        <div>
          <p className="label-mono text-muted-foreground">Try one of these</p>
          <div className="mt-6 space-y-3">
            {PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => send(p)}
                className="w-full border border-border px-5 py-4 text-left font-serif text-lg transition-colors hover:border-primary"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
