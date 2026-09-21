import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, ActionButton } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";
import { useStatementData } from "../lib/use-statement";
import { downloadStatementCsv, downloadStatementPdf, monthLabel } from "../lib/statement";

export const Route = createFileRoute("/statement/$month")({
  head: () => ({
    meta: [
      { title: "Monthly Statement - Spendly" },
      {
        name: "description",
        content:
          "A single-month statement: total spent, highest and lowest categories, category and subcategory totals, the month comparison table and a day-by-day breakdown.",
      },
      { property: "og:title", content: "Monthly Statement - Spendly" },
      {
        property: "og:description",
        content: "Total spent, category totals and a day-by-day breakdown for one month.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Statement,
});

function Statement() {
  const { month } = Route.useParams();
  const { profile } = useBudget();
  const data = useStatementData(month);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("print") !== "1") return;
    const t = setTimeout(() => window.print(), 500);
    return () => clearTimeout(t);
  }, [month]);

  const { summary, categories, days, rows, detailed } = data;

  return (
    <PageShell eyebrow="05 - Statement" title={monthLabel(month)}>
      <div className="relative mb-14 flex flex-wrap gap-3 print:hidden">
        <ActionButton onClick={() => window.print()}>Print / save as PDF</ActionButton>
        <ActionButton variant="ghost" onClick={() => setMenu((v) => !v)}>
          Download
        </ActionButton>
        {menu && (
          <div className="absolute left-0 top-full z-10 mt-2 border border-border bg-card">
            <button
              className="label-mono block w-full px-5 py-3 text-left hover:text-primary"
              onClick={() => {
                downloadStatementCsv(data);
                setMenu(false);
              }}
            >
              Download CSV
            </button>
            <button
              className="label-mono block w-full border-t border-border px-5 py-3 text-left hover:text-primary"
              onClick={() => {
                void downloadStatementPdf(data, profile.name);
                setMenu(false);
              }}
            >
              Download PDF
            </button>
          </div>
        )}
        <Link to="/history" className="label-mono self-center text-muted-foreground hover:text-primary">
          Back to history
        </Link>
      </div>

      <section className="statement-print-overview">
        <h2 className="label-mono text-muted-foreground">Summary</h2>
        <div className="mt-6 grid gap-px border border-border bg-border sm:grid-cols-3">
          <div className="bg-background px-6 py-8">
            <p className="label-mono text-muted-foreground">Total spent</p>
            <p className="mt-3 font-display text-3xl font-bold text-primary">{inr(summary.total)}</p>
          </div>
          <div className="bg-background px-6 py-8">
            <p className="label-mono text-muted-foreground">Highest category</p>
            <p className="mt-3 font-display text-3xl font-bold">
              {summary.highest ? inr(summary.highest.total) : " - "}
            </p>
            <p className="label-mono mt-2 text-muted-foreground">{summary.highest?.category ?? ""}</p>
          </div>
          <div className="bg-background px-6 py-8">
            <p className="label-mono text-muted-foreground">Lowest category</p>
            <p className="mt-3 font-display text-3xl font-bold">
              {summary.lowest ? inr(summary.lowest.total) : " - "}
            </p>
            <p className="label-mono mt-2 text-muted-foreground">{summary.lowest?.category ?? ""}</p>
          </div>
        </div>
      </section>

      <section className="statement-print-overview mt-14">
        <h2 className="label-mono text-muted-foreground">Category totals</h2>
        {!detailed && (
          <p className="mt-6 font-serif text-xl text-muted-foreground">
            Detailed category breakdown isn't available for past months.
          </p>
        )}
        {detailed && categories.length === 0 && (
          <p className="mt-6 font-serif text-xl text-muted-foreground">
            No expenses recorded this month yet.
          </p>
        )}
        {categories.map((c) => (
          <div key={c.category} className="pt-8">
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
              <h3 className="font-display text-lg font-bold">{c.category}</h3>
              <span className="font-display text-lg font-bold">{inr(c.total)}</span>
            </div>
            {c.subcategories.map((s) => (
              <div
                key={s.name}
                className="flex items-center justify-between gap-4 border-b border-border/60 py-3 pl-6"
              >
                <span className="truncate font-mono text-xs text-muted-foreground">{s.name}</span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {inr(s.total)}
                </span>
              </div>
            ))}
          </div>
        ))}
      </section>

      <section className="mt-14 print:break-before-page">
        <h2 className="label-mono text-muted-foreground">Month against month</h2>
        <table className="mt-6 w-full text-left">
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
      </section>

      {days.length > 0 && (
        <section className="mt-14 print:break-before-page">
          <h2 className="label-mono text-muted-foreground">Daily overview - {monthLabel(month)}</h2>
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
      )}
    </PageShell>
  );
}
