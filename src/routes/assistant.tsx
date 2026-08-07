import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { PageShell, Card, ActionButton } from "../components/ui-kit";
import { useBudget } from "../lib/budget-store";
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
  "How do I compare to other students on food?",
];

type Msg = { role: "you" | "spendly"; text: string };

function Assistant() {
  const { byCategory, totalExpenses, totalIncome, remaining, income, expenses, goals, history, peerAverages, timezone } =
    useBudget();

  const ask = useServerFn(askAssistant);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [thread, setThread] = useState<Msg[]>([
    {
      role: "spendly",
      text: "I can see this month's budget. Ask me where the money is going, or what to cut.",
    },
  ]);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const priorThread = thread;
    setThread((t) => [...t, { role: "you", text: question }]);
    setInput("");
    setBusy(true);
    try {
      const result = await ask({
        data: {
          question,
          history: priorThread.slice(1).map((m) => ({
            role: m.role === "you" ? ("user" as const) : ("assistant" as const),
            content: m.text,
          })),
          snapshot: {
            timezone,
            totalIncome,
            totalExpenses,
            remaining,
            savingsTarget: income.savingsTarget,
            byCategory: byCategory.map((c) => ({ name: c.name, amount: c.amount })),
            expenses: expenses.map((e) => ({
              name: e.name,
              category: e.category,
              amount: e.amount,
              date: e.date,
            })),
            goals: goals.map((g) => ({
              name: g.name,
              target: g.target,
              saved: g.saved,
              deadline: g.deadline,
            })),
            history: history.map((h) => ({
              month: h.month,
              budget: h.budget,
              expenses: h.expenses,
            })),
            peerAverages: peerAverages.map((p) => ({
              category: p.category,
              average: p.average,
              students: p.students,
            })),

          },
        },
      });
      setThread((t) => [...t, { role: "spendly", text: result.text }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      toast.error(message);
      setThread((t) => [...t, { role: "spendly", text: `Sorry — ${message}` }]);
    } finally {
      setBusy(false);
    }
  };


  return (
    <PageShell
      eyebrow="07 — AI Budget Assistant"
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
            {busy && (
              <p className="label-mono animate-pulse text-muted-foreground">spendly is thinking…</p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="mt-8 grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-t border-border pt-6"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your budget…"
              disabled={busy}
              className="min-w-0 border border-border bg-secondary px-4 py-3 font-display outline-none focus:border-primary disabled:opacity-60"
            />
            <ActionButton type="submit" disabled={busy}>
              {busy ? "…" : "Ask"}
            </ActionButton>
          </form>
        </Card>

        <div>
          <p className="label-mono text-muted-foreground">Try one of these</p>
          <div className="mt-6 space-y-3">
            {PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => void send(p)}
                disabled={busy}
                className="w-full border border-border px-5 py-4 text-left font-serif text-lg transition-colors hover:border-primary disabled:opacity-50"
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
