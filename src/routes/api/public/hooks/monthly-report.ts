import { rupeesToPaise } from "@/lib/money";
/**
 * Automated monthly report email.
 *
 * Called by pg_cron on the last day of each month (and manually for testing).
 * For every user it builds the Monthly Report PDF for the month that just
 * ended and emails it with a short, minimal note.
 *
 * POST body (all optional):
 *   { "month": "2026-07", "email": "one@user.com", "dryRun": true }
 */
import { createFileRoute } from "@tanstack/react-router";

import type { ReportRow } from "@/lib/monthly-report-pdf";
import { categoryBreakdown, groupByDay } from "@/lib/expense-days";
import {
  monthlyReportHtml,
  monthlyReportSubject,
  monthlyReportText,
} from "@/lib/monthly-report-email";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const pad = (n: number) => String(n).padStart(2, "0");
const monthLabel = (key: string) =>
  `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
const monthName = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1]!;

function shiftMonth(key: string, delta: number) {
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7)) - 1 + delta;
  const d = new Date(Date.UTC(y, m, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export const Route = createFileRoute("/api/public/hooks/monthly-report")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { consumeRateLimit, rateLimitedResponse, requestAddress } = await import(
          "@/lib/rate-limit.server"
        );
        const requestLimit = await consumeRateLimit(
          { name: "monthly-report-hook", limit: 5, windowSeconds: 60 },
          requestAddress(request),
        );
        if (!requestLimit.allowed) return rateLimitedResponse(requestLimit.retryAfter);

        const providedToken = request.headers.get("x-report-token")?.trim();
        if (!providedToken || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(providedToken)) {
          return json({ error: "Unauthorized" }, 401);
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: tokenAccepted, error: tokenError } = await supabaseAdmin.rpc(
          "consume_monthly_report_token",
          { _token: providedToken },
        );
        if (tokenError || tokenAccepted !== true) {
          return json({ error: "Unauthorized" }, 401);
        }

        const resendKey = process.env["RESEND_API_KEY"];
        const from = process.env["RESEND_FROM"] ?? "Spendly <onboarding@resend.dev>";
        const siteUrl = process.env["SITE_URL"] ?? "https://breezy-docs-theme.lovable.app";

        let body: { month?: string; email?: string; dryRun?: boolean } = {};
        try {
          body = (await request.json()) as typeof body;
        } catch {
          body = {};
        }

        // The month that just ended, from the real send-time date.
        const now = new Date();
        const currentKey = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}`;
        const reportKey =
          body.month && /^\d{4}-\d{2}$/.test(body.month)
            ? body.month
            : shiftMonth(currentKey, -1);
        const nextKey = shiftMonth(reportKey, 1);
        const reportMonth = monthName(reportKey);
        const nextMonth = monthName(nextKey);

        // pdf-lib is only needed when this scheduled endpoint runs. Keeping it
        // out of the route module prevents its Node-oriented helpers from being
        // evaluated during global Worker startup for every website request.
        const { buildMonthlyReportPdf } = await import("@/lib/monthly-report-pdf");

        let profileQuery = supabaseAdmin
          .from("profiles")
          .select("id, name, email")
          .neq("email", "");
        if (body.email) profileQuery = profileQuery.eq("email", body.email);
        const { data: profiles, error: profilesError } = await profileQuery;
        if (profilesError) return json({ error: profilesError.message }, 500);

        // Six-month window ending with the report month.
        const firstKey = shiftMonth(reportKey, -5);
        const windowStart = `${firstKey}-01`;
        const windowEnd = `${nextKey}-01`;
        const keys = Array.from({ length: 6 }, (_, i) => shiftMonth(firstKey, i));

        const results: Array<{ status: string }> = [];

        for (const profile of profiles ?? []) {
          try {
            const [{ data: txns }, { data: budgets }, { data: dayTxns }] = await Promise.all([
              supabaseAdmin
                .from("transactions")
                .select("amount, type, occurred_on")
                .eq("user_id", profile.id)
                .gte("occurred_on", windowStart)
                .lt("occurred_on", windowEnd),
              supabaseAdmin
                .from("monthly_budgets")
                .select("year, month, total_budget")
                .eq("user_id", profile.id),
              supabaseAdmin
                .from("transactions")
                .select(
                  "amount, type, occurred_on, description, categories(name), subcategories(name)",
                )
                .eq("user_id", profile.id)
                .eq("type", "expense")
                .gte("occurred_on", `${reportKey}-01`)
                .lt("occurred_on", `${nextKey}-01`)
                .order("occurred_on", { ascending: false }),
            ]);

            const rows: ReportRow[] = keys.map((key) => {
              const inMonth = (txns ?? []).filter((t) => t.occurred_on.slice(0, 7) === key);
              const income = inMonth
                .filter((t) => t.type === "income")
                .reduce((s, t) => s + rupeesToPaise(t.amount), 0);
              const expenses = inMonth
                .filter((t) => t.type === "expense")
                .reduce((s, t) => s + rupeesToPaise(t.amount), 0);
              const planned = (budgets ?? []).find(
                (b) => `${b.year}-${pad(b.month)}` === key,
              )?.total_budget;
              const budget = rupeesToPaise(planned ?? 0) > 0 ? rupeesToPaise(planned) : income;
              return { month: monthLabel(key), budget, expenses, savings: budget - expenses };
            });

            const dayItems = (dayTxns ?? []).map((t) => {
                const sub = t.subcategories as { name: string } | null;
                const cat = t.categories as { name: string } | null;
                return {
                  date: t.occurred_on,
                  name: sub?.name ?? t.description ?? "Expense",
                  category: cat?.name ?? "Uncategorised",
                amount: rupeesToPaise(t.amount),
              };
            });
            const days = groupByDay(dayItems);
            const categories = categoryBreakdown(dayItems);

            const pdf = await buildMonthlyReportPdf({
              name: profile.name ?? "",
              reportMonthLabel: monthLabel(reportKey),
              rows,
              days,
              categories,
            });


            if (body.dryRun) {
              results.push({ status: "dry-run" });
              continue;
            }
            if (!resendKey) {
              results.push({ status: "skipped" });
              continue;
            }

            const res = await fetch("https://api.resend.com/emails", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${resendKey}`,
              },
              body: JSON.stringify({
                from,
                to: [profile.email],
                subject: monthlyReportSubject(reportMonth),
                html: monthlyReportHtml({
                  name: profile.name ?? "",
                  reportMonth,
                  nextMonth,
                  plannerUrl: `${siteUrl}/planner`,
                }),
                text: monthlyReportText({
                  name: profile.name ?? "",
                  reportMonth,
                  nextMonth,
                  plannerUrl: `${siteUrl}/planner`,
                }),
                attachments: [
                  {
                    filename: `spendly-${reportKey}-report.pdf`,
                    content: toBase64(pdf),
                  },
                ],
              }),
            });

            if (!res.ok) {
              const detail = await res.text();
              console.error(`Resend failed [${res.status}]: ${detail}`);
              results.push({ status: "error" });
            } else {
              results.push({ status: "sent" });
            }
          } catch (err) {
            console.error("monthly-report failure", err);
            results.push({ status: "error" });
          }
        }

        const counts = results.reduce<Record<string, number>>((summary, result) => {
          summary[result.status] = (summary[result.status] ?? 0) + 1;
          return summary;
        }, {});
        return json({ reportMonth, reportKey, count: results.length, counts });
      },
    },
  },
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
