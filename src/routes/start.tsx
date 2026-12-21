import { parseMoneyInput, sanitizeMoneyInput } from "@/lib/money";
import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useBudget } from "../lib/budget-store";

export const Route = createFileRoute("/start")({
  head: () => ({
    meta: [
      { title: "Start Your Budget - Spendly" },
      {
        name: "description",
        content: "Add your monthly income, next payday and next bill to start a budget saved on this device.",
      },
      { property: "og:title", content: "Start Your Budget - Spendly" },
      {
        property: "og:description",
        content: "Start a private Spendly budget that stays on this device until you sign in.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StartBudget,
});

function StartBudget() {
  const { cloud, mode, saveInitialBudget, startGuestBudget, startBlankBudget } = useBudget();
  const navigate = useNavigate();
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [nextPayday, setNextPayday] = useState("");
  const [nextBill, setNextBill] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (mode === "demo") startGuestBudget();
  }, [mode, startGuestBudget]);

  if (cloud) return <Navigate to="/dashboard" replace />;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const income = parseMoneyInput(monthlyIncome) ?? 0;
    const bill = nextBill === "" ? 0 : parseMoneyInput(nextBill) ?? 0;
    if (!Number.isFinite(income) || income <= 0) {
      setMessage("Enter your monthly income to continue.");
      return;
    }
    if (!nextPayday) {
      setMessage("Choose your next payday to continue.");
      return;
    }
    if (!Number.isFinite(bill) || bill < 0) {
      setMessage("Next bill cannot be negative.");
      return;
    }
    saveInitialBudget({ monthlyIncome: income, nextPayday, nextBill: bill });
    void navigate({ to: "/dashboard" });
  };

  return (
    <main className="setup-shell mx-auto min-h-screen max-w-[430px] border-x border-border px-5 py-5">
      <header className="flex items-center justify-between">
        <span className="font-display text-xl font-bold tracking-tight">
          Spendly<span className="text-primary">.</span>
        </span>
        <Link
          to="/"
          className="rounded-full border border-border px-4 py-2 font-mono text-xs text-muted-foreground hover:border-primary hover:text-primary"
        >
          Back
        </Link>
      </header>

      <form onSubmit={submit} className="setup-card mt-10" noValidate>
        <span className="inline-flex rounded-full bg-primary/10 px-3 py-1.5 font-mono text-[11px] text-primary">
          Saved on this device
        </span>
        <h1 className="mt-5 font-display text-4xl font-bold tracking-tight">Your first budget</h1>
        <p className="mt-3 font-display text-sm leading-relaxed text-muted-foreground">
          Start with the basics. You can add categories, goals and expenses next.
        </p>

        <label className="mt-8 block font-display text-sm font-medium">
          Monthly income (₹)
          <input
            type="text"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={monthlyIncome}
            onChange={(event) => setMonthlyIncome(sanitizeMoneyInput(event.target.value))}
            placeholder="0"
            className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3.5 font-display text-base text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"
          />
        </label>

        <label className="mt-5 block font-display text-sm font-medium">
          Next payday
          <input
            type="date"
            value={nextPayday}
            onChange={(event) => setNextPayday(event.target.value)}
            className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3.5 font-display text-base text-foreground outline-none focus:border-primary"
          />
        </label>

        <label className="mt-5 block font-display text-sm font-medium">
          Next bill <span className="font-normal text-muted-foreground">(optional)</span>
          <input
            type="text"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={nextBill}
            onChange={(event) => setNextBill(sanitizeMoneyInput(event.target.value))}
            placeholder="0"
            className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3.5 font-display text-base text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"
          />
        </label>

        {message && (
          <p role="alert" className="mt-4 font-mono text-xs text-destructive">
            {message}
          </p>
        )}

        <button
          type="submit"
          className="mt-7 w-full rounded-full bg-primary px-5 py-4 font-display text-[15px] font-bold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Continue
        </button>
        <div className="mt-3 text-center">
          <Link to="/dashboard" onClick={startBlankBudget} className="font-display text-[13px] font-medium text-primary hover:opacity-80">
            Set up later
          </Link>
        </div>
        <p className="mt-4 text-center font-mono text-[11px] leading-relaxed text-muted-foreground">
          Everything stays on this device until you sign in.
        </p>
      </form>
    </main>
  );
}
