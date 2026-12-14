import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell, Card, ActionButton } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";
import { useStatementData, useStatementMonths } from "../lib/use-statement";
import { downloadStatementCsv, downloadStatementPdf, monthLabel } from "../lib/statement";

function StatementMonthRow({ monthKey }: { monthKey: string }) {
  const { profile } = useBudget();
  const data = useStatementData(monthKey);
  const [menu, setMenu] = useState(false);

  return (
    <div className="relative flex items-center justify-between gap-4 border-b border-border py-4">
      <Link
        to="/statement/$month"
        params={{ month: monthKey }}
        className="font-display hover:text-primary"
      >
        {monthLabel(monthKey)}
      </Link>
      <div className="flex shrink-0 items-center gap-5">
        <button
          onClick={() => setMenu((v) => !v)}
          className="label-mono text-muted-foreground hover:text-primary"
        >
          Download
        </button>
        <Link
          to="/statement/$month"
          params={{ month: monthKey }}
          search={{ print: "1" }}
          className="label-mono text-muted-foreground hover:text-primary"
        >
          Print
        </Link>
      </div>
      {menu && (
        <div className="absolute right-0 top-full z-10 mt-1 border border-border bg-card">
          <button
            className="label-mono block w-full px-5 py-3 text-left hover:text-primary"
            onClick={() => {
              downloadStatementCsv(data);
              setMenu(false);
            }}
          >
            CSV
          </button>
          <button
            className="label-mono block w-full border-t border-border px-5 py-3 text-left hover:text-primary"
            onClick={() => {
              void downloadStatementPdf(data, profile.name);
              setMenu(false);
            }}
          >
            PDF
          </button>
        </div>
      )}
    </div>
  );
}


export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Monthly History - Spendly" },
      {
        name: "description",
        content:
          "Compare budgets, expenses and savings across months, follow the budget trend line, and download per-month statements.",
      },
      { property: "og:title", content: "Monthly History - Spendly" },
      {
        property: "og:description",
        content: "Compare months, track the budget trend, and download per-month statements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: History,
});

function History() {
  const {
    totalIncome,
    totalExpenses,
    history,
    currentMonthName,
  } = useBudget();

  const rows = [
    ...history,
    ...(totalIncome > 0 || totalExpenses > 0
      ? [{ month: `${currentMonthName} (current)`, budget: totalIncome, expenses: totalExpenses }]
      : []),
  ].map((r) => ({ ...r, savings: r.budget - r.expenses }));


  const months = useStatementMonths();
  const [showAll, setShowAll] = useState(false);
  const visibleMonths = showAll ? months : months.slice(0, 3);


  const max = Math.max(1, ...rows.map((r) => r.budget));
  const points = rows.length > 1
    ? rows
        .map((r, i) => `${(i / (rows.length - 1)) * 100},${100 - (r.expenses / max) * 90}`)
        .join(" ")
    : "";

  const exportCsv = () => {
    const lines = ["Month,Budget,Expenses,Savings"].concat(
      rows.map((r) => `${r.month},${r.budget},${r.expenses},${r.savings}`),
    );
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "spendly-monthly-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (rows.length === 0) {
    return (
      <PageShell
        eyebrow="05 - History"
        title="Month against month."
        lede="Your monthly history appears after you add real income or an expense."
      >
        <Card>
          <p className="font-serif text-2xl text-muted-foreground">No monthly history yet.</p>
          <p className="mt-3 font-mono text-xs leading-relaxed text-muted-foreground">
            Add your first expense to start a report. Sample figures never appear in your budget.
          </p>
          <div className="mt-6">
            <Link to="/expenses">
              <ActionButton>Add my first expense</ActionButton>
            </Link>
          </div>
        </Card>
      </PageShell>
    );
  }

  const best = [...rows].sort((a, b) => b.savings - a.savings)[0]!;

  return (
    <PageShell
      eyebrow="05 - History"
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

          <section className="mt-14 print:hidden">
            <h2 className="label-mono text-muted-foreground">Monthly statement</h2>
            <div className="mt-6">
              {visibleMonths.map((key) => (
                <StatementMonthRow key={key} monthKey={key} />
              ))}
            </div>
            {months.length > 3 && (
              <button
                onClick={() => setShowAll((v) => !v)}
                className="label-mono mt-6 text-primary hover:opacity-80"
              >
                {showAll ? "Show less" : "View more"}
              </button>
            )}
          </section>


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
