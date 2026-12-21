import { moneyDecimal } from "@/lib/money";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell, ActionButton } from "../components/ui-kit";
import { AppIcon } from "../components/app-icons";
import { StatementDocument } from "../components/statement-document";
import { inr, useBudget } from "../lib/budget-store";
import { useStatementData, useStatementMonths } from "../lib/use-statement";
import { downloadStatementCsv, downloadStatementPdf, monthLabel } from "../lib/statement";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Reports - Spendly" },
      { name: "description", content: "Preview and download monthly statements with summary, category targets, month comparisons and daily expense details." },
      { property: "og:title", content: "Reports - Spendly" },
      { property: "og:description", content: "Month-scoped PDF and CSV statements, plus your budget history and trend." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: History,
});

function History() {
  const {
    expenses,
    totalIncome,
    totalExpenses,
    history,
    currentMonthName,
    currentMonthKey,
    profile,
    startDemo,
  } = useBudget();
  const months = useStatementMonths();
  const [selected, setSelected] = useState("");
  const [format, setFormat] = useState<"PDF" | "CSV">("PDF");
  const [showAll, setShowAll] = useState(false);
  const selectedMonth = months.includes(selected) ? selected : months[0] ?? currentMonthKey;
  const data = useStatementData(selectedMonth);
  const visibleMonths = showAll ? months : months.slice(0, 3);

  const rows = [
    ...history,
    ...(totalIncome > 0 || totalExpenses > 0 ? [{ month: `${currentMonthName} (current)`, budget: totalIncome, expenses: totalExpenses }] : []),
  ].map((row) => ({ ...row, savings: row.budget - row.expenses }));
  const max = Math.max(1, ...rows.map((row) => Math.max(row.budget, row.expenses)));
  const points = rows.length > 1 ? rows.map((row, index) => `${(index / (rows.length - 1)) * 100},${100 - (row.expenses / max) * 90}`).join(" ") : "";
  const best = [...rows].sort((a, b) => b.savings - a.savings)[0];

  const exportHistory = () => {
    const lines = [`Month,Budget,Expenses,Savings${data.sample ? ",is_sample" : ""}`].concat(rows.map((row) => `${row.month},${moneyDecimal(row.budget)},${moneyDecimal(row.expenses)},${moneyDecimal(row.savings)}${data.sample ? ",true" : ""}`));
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${data.sample ? "spendly-sample" : "spendly"}-monthly-report.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (expenses.length === 0) {
    return (
      <PageShell eyebrow="Your records" title="Reports">
        <section className="reports-empty rounded-[22px] border border-border bg-card px-4 py-12 text-center">
          <AppIcon name="file" className="mx-auto h-14 w-14 text-muted-foreground" />
          <h2 className="mt-4 font-display text-lg font-semibold">No reports yet</h2>
          <p className="mt-1.5 font-display text-[13px] text-muted-foreground">Your first report will appear after you add an expense.</p>
          <Link to="/voice" className="mt-5 block rounded-full bg-primary px-5 py-3.5 font-display text-sm font-bold text-primary-foreground">Add my first expense</Link>
          <Link to="/history" onClick={startDemo} className="mt-2.5 block rounded-full border border-border px-5 py-3.5 font-display text-sm font-semibold">Preview a sample statement</Link>
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell eyebrow="Your records" title="Reports">
      <div className="reports-grid">
      <div className="reports-controls">
      <p className="font-display text-[13px] text-muted-foreground">{data.sample ? "Sample budget" : "Personal budget"}</p>
      <p className="label-mono mb-2 mt-5 text-muted-foreground">Report type</p>
      <span className="inline-block rounded-full border border-primary bg-primary px-3 py-2 font-display text-[13px] font-semibold text-primary-foreground">Monthly statement</span>

      <p className="label-mono mb-2 mt-5 text-muted-foreground">Month</p>
      <div className="mb-3 rounded-[22px] border border-border bg-card p-2">
        {visibleMonths.map((month) => (
          <button key={month} type="button" onClick={() => setSelected(month)} className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left font-display text-sm ${selectedMonth === month ? "bg-secondary font-semibold text-foreground" : "text-muted-foreground"}`}>
            <span>{monthLabel(month)}</span><span>{selectedMonth === month ? "Selected" : "View"}</span>
          </button>
        ))}
        {months.length > 3 && <button type="button" onClick={() => setShowAll((value) => !value)} className="w-full py-2 text-center font-display text-xs font-semibold text-primary">{showAll ? "Show less" : "View more"}</button>}
      </div>

      <p className="label-mono mb-2 mt-5 text-muted-foreground">File format</p>
      <div className="mb-4 flex rounded-full bg-card p-1">
        {(["PDF", "CSV"] as const).map((item) => <button key={item} type="button" onClick={() => setFormat(item)} className={`flex-1 rounded-full py-2.5 font-display text-sm font-semibold ${format === item ? "bg-secondary text-foreground" : "text-muted-foreground"}`}>{item}</button>)}
      </div>

      </div>
      <div className="reports-preview"><StatementDocument data={data} compact /></div>
      <div className="reports-download">
      <button type="button" onClick={() => format === "CSV" ? downloadStatementCsv(data) : void downloadStatementPdf(data, profile.name)} className="mt-4 w-full rounded-full bg-primary px-5 py-3.5 font-display text-[15px] font-bold text-primary-foreground">Download {data.sample ? "sample " : ""}{format}</button>
      <p className="mt-2 text-center font-mono text-[10px] text-muted-foreground">{data.sample ? "spendly-sample-statement" : "spendly-statement"}-{selectedMonth}.{format.toLowerCase()}</p>
      <Link to="/statement/$month" params={{ month: selectedMonth }} className="mt-3 block text-center font-display text-xs font-semibold text-primary">Open full statement</Link>

      </div>
      </div>

      <section className="mt-8 rounded-[22px] border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3"><h2 className="font-display text-sm font-semibold">History & trend</h2><button type="button" onClick={exportHistory} className="font-display text-xs font-semibold text-primary">Download CSV</button></div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[340px] text-left">
            <thead><tr className="border-b border-border">{["Month", "Budget", "Expenses", "Savings"].map((heading) => <th key={heading} className="label-mono py-2 font-normal text-muted-foreground">{heading}</th>)}</tr></thead>
            <tbody>{rows.map((row) => <tr key={row.month} className="border-b border-border"><td className="py-3 font-display text-xs">{row.month}</td><td className="py-3 font-mono text-[10px]">{inr(row.budget)}</td><td className="py-3 font-mono text-[10px]">{inr(row.expenses)}</td><td className={`py-3 font-mono text-[10px] ${row.savings < 0 ? "text-destructive" : "text-primary"}`}>{inr(row.savings)}</td></tr>)}</tbody>
          </table>
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-6 h-36 w-full"><polyline points={points} fill="none" stroke="var(--primary)" strokeWidth="1.4" vectorEffect="non-scaling-stroke" /></svg>
        {best && <p className="mt-3 border-t border-border pt-3 font-display text-xs text-muted-foreground">Best month so far: <span className="text-primary">{best.month}</span>, saving {inr(best.savings)}.</p>}
      </section>
    </PageShell>
  );
}
