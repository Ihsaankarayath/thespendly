import { createFileRoute } from "@tanstack/react-router";
import { PageShell, Card, ActionButton } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Monthly History — Spendly" },
      {
        name: "description",
        content:
          "Compare budgets, expenses and savings across months, follow the budget trend line, and export a monthly report as CSV.",
      },
      { property: "og:title", content: "Monthly History — Spendly" },
      {
        property: "og:description",
        content: "Compare months, follow the trend, and export your budget report.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: History,
});

function History() {
  const { totalIncome, totalExpenses, history, currentMonthName } = useBudget();

  const rows = [
    ...history,
    { month: `${currentMonthName} (current)`, budget: totalIncome, expenses: totalExpenses },
  ].map((r) => ({ ...r, savings: r.budget - r.expenses }));

  const max = Math.max(...rows.map((r) => r.budget));
  const points = rows
    .map((r, i) => `${(i / (rows.length - 1)) * 100},${100 - (r.expenses / max) * 90}`)
    .join(" ");

  const exportCsv = () => {
    const csv = ["Month,Budget,Expenses,Savings"]
      .concat(rows.map((r) => `${r.month},${r.budget},${r.expenses},${r.savings}`))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "spendly-monthly-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const best = [...rows].sort((a, b) => b.savings - a.savings)[0];

  return (
    <PageShell
      eyebrow="06 — Monthly History"
      title="Month against month."
      lede="One month tells you nothing. Six tell you whether you're improving or quietly drifting."
    >
      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] print:block">
        <div>
          <table className="w-full text-left">

            <thead>
              <tr className="border-b border-border">
                {["Month", "Budget", "Expenses", "Savings"].map((h) => (
                  <th key={h} className="label-mono py-4 font-normal text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.month} className="border-b border-border">
                  <td className="py-5 font-display">{r.month}</td>
                  <td className="py-5 font-mono text-sm">{inr(r.budget)}</td>
                  <td className="py-5 font-mono text-sm">{inr(r.expenses)}</td>
                  <td
                    className={`py-5 font-mono text-sm ${
                      r.savings >= 0 ? "text-primary" : "text-destructive"
                    }`}
                  >
                    {inr(r.savings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-8 flex flex-wrap gap-3 print:hidden">
            <ActionButton onClick={exportCsv}>Download report (CSV)</ActionButton>
            <ActionButton variant="ghost" onClick={() => window.print()}>
              Print / save as PDF
            </ActionButton>
          </div>
        </div>

        <Card className="print:break-before-page">

          <p className="label-mono text-muted-foreground">Budget trend</p>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-8 h-56 w-full">
            <polyline
              points={points}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="1.4"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <div className="mt-4 flex justify-between">
            {rows.map((r) => (
              <span key={r.month} className="label-mono text-muted-foreground">
                {r.month.slice(0, 3)}
              </span>
            ))}
          </div>
          <p className="mt-10 border-t border-border pt-6 font-serif text-xl">
            Best month so far: <span className="text-primary">{best.month}</span>, saving{" "}
            {inr(best.savings)}.
          </p>
        </Card>
      </div>
    </PageShell>
  );
}
