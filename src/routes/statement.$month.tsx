import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { PageShell, ActionButton } from "../components/ui-kit";
import { StatementDocument } from "../components/statement-document";
import { useBudget } from "../lib/budget-store";
import { useStatementData } from "../lib/use-statement";
import { downloadStatementCsv, downloadStatementPdf } from "../lib/statement";

export const Route = createFileRoute("/statement/$month")({
  head: () => ({
    meta: [
      { title: "Monthly Statement - Spendly" },
      { name: "description", content: "A single-month statement with summary, category and subcategory totals, targets, month comparisons and daily details." },
      { property: "og:title", content: "Monthly Statement - Spendly" },
      { property: "og:description", content: "Total spent, category totals and a day-by-day breakdown for one month." },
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

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("print") !== "1") return;
    const timer = setTimeout(() => window.print(), 500);
    return () => clearTimeout(timer);
  }, [month]);

  return (
    <PageShell eyebrow="Monthly statement" title={data.monthLabel}>
      <div className="mb-5 flex flex-wrap gap-2 print:hidden">
        <ActionButton onClick={() => void downloadStatementPdf(data, profile.name)}>Download PDF</ActionButton>
        <ActionButton variant="ghost" onClick={() => downloadStatementCsv(data)}>Download CSV</ActionButton>
        <ActionButton variant="ghost" onClick={() => window.print()}>Print</ActionButton>
        <Link to="/history" className="self-center px-2 font-display text-xs font-semibold text-primary">Back to Reports</Link>
      </div>
      <StatementDocument data={data} />
    </PageShell>
  );
}
