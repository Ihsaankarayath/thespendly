import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageShell, Card, ActionButton } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";
import { groupByDay } from "../lib/expense-days";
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
      { title: "Monthly History — Spendly" },
      {
        name: "description",
        content:
          "Compare budgets, expenses and savings across months, see a day-by-day breakdown of the current month, follow the budget trend line, and export a monthly report.",
      },
      { property: "og:title", content: "Monthly History — Spendly" },
      {
        property: "og:description",
        content: "Compare months, review daily spending, and export your budget report.",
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
    currentMonthKey,
    todayKey,
    expenses,
  } = useBudget();

  const rows = [
    ...history,
    { month: `${currentMonthName} (current)`, budget: totalIncome, expenses: totalExpenses },
  ].map((r) => ({ ...r, savings: r.budget - r.expenses }));

  const days = useMemo(
    () =>
      groupByDay(
        expenses.filter((e) => (e.date ?? "").slice(0, 7) === currentMonthKey),
        todayKey,
      ),
    [expenses, currentMonthKey, todayKey],
  );

  const months = useStatementMonths();
  const [showAll, setShowAll] = useState(false);
  const visibleMonths = showAll ? months : months.slice(0, 3);


  const max = Math.max(...rows.map((r) => r.budget));
  const points = rows
    .map((r, i) => `${(i / (rows.length - 1)) * 100},${100 - (r.expenses / max) * 90}`)
    .join(" ");

  const exportCsv = () => {
    const lines = ["Month,Budget,Expenses,Savings"].concat(
      rows.map((r) => `${r.month},${r.budget},${r.expenses},${r.savings}`),
    );
    lines.push("");
    lines.push(`Daily overview — ${currentMonthName}`);
    lines.push("Date,Subcategory,Category,Amount");
    for (const day of days) {
      for (const e of day.items) {
        lines.push(`${day.key},"${e.name}","${e.category}",${e.amount}`);
      }
      lines.push(`${day.key},TOTAL,,${day.total}`);
    }
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "spendly-monthly-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const best = [...rows].sort((a, b) => b.savings - a.savings)[0];

  return (
    <PageShell
      eyebrow="05 — History"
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


          <section className="mt-14 print:mt-0 print:break-before-page">
            <h2 className="label-mono text-muted-foreground">
              Daily overview — {currentMonthName}
            </h2>
            {days.length === 0 && (
              <p className="mt-6 font-serif text-xl text-muted-foreground">
                No expenses recorded this month yet.
              </p>
            )}
            {days.map((day) => (
              <div key={day.key} className="pt-8">
                <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                  <h3 className="label-mono text-primary">{day.label}</h3>
                  <span className="font-display text-xl font-bold">{inr(day.total)}</span>
                </div>
                {day.items.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-4 border-b border-border/60 py-4 pl-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display">{e.name}</p>
                      <p className="label-mono text-muted-foreground">{e.category}</p>
                    </div>
                    <span className="shrink-0 font-display">{inr(e.amount)}</span>
                  </div>
                ))}
              </div>
            ))}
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
