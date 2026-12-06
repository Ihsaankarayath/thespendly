import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { sendWeeklySummaryEmail } from "../lib/weekly-summary.functions";

import { PageShell, Card, ActionButton } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";
import { getStoredTheme, setStoredTheme, type Theme } from "../lib/theme";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings - Spendly" },
      {
        name: "description",
        content:
          "Switch appearance, manage reminders for budgets, savings and overspending, export or reset your data, and handle account security.",
      },
      { property: "og:title", content: "Settings - Spendly" },
      {
        property: "og:description",
        content: "Appearance, notifications, data export and account controls for Spendly.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});

const REMINDERS = ["Monthly budget reminder", "Savings reminder", "Overspending alert"];
const REMINDERS_KEY = "spendly-reminders";
const DEFAULT_TOGGLES: Record<string, boolean> = {
  "Monthly budget reminder": true,
  "Savings reminder": true,
  "Overspending alert": false,
};

function Settings() {
  const {
    monthExpenses: expenses,
    goals,
    income,
    reset,
    shareStats,
    setShareStats,
    cloud,
    splurge,
    setSplurge,
  } = useBudget();
  const [theme, setTheme] = useState<Theme>("dark");
  const [savingShare, setSavingShare] = useState(false);
  const [toggles, setToggles] = useState<Record<string, boolean>>(DEFAULT_TOGGLES);
  const [sendingSummary, setSendingSummary] = useState(false);
  const sendSummary = useServerFn(sendWeeklySummaryEmail);

  const emailWeeklySummary = async () => {
    if (sendingSummary) return;
    setSendingSummary(true);
    try {
      const res = await sendSummary({ data: undefined } as never);
      if (res?.sent) toast.success(`Weekly summary sent to ${res.email}.`);
      else if (res?.reason === "no_email") toast.error("No email address on your account.");
      else toast.error("That address can't receive emails right now.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Couldn't send the summary.";
      toast.error(message);
    } finally {
      setSendingSummary(false);
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(REMINDERS_KEY);
      if (raw) setToggles({ ...DEFAULT_TOGGLES, ...(JSON.parse(raw) as Record<string, boolean>) });
    } catch {
      /* ignore malformed storage */
    }
  }, []);

  const setReminder = (name: string, on: boolean) => {
    setToggles((t) => {
      const next = { ...t, [name]: on };
      try {
        localStorage.setItem(REMINDERS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const toggleShare = async () => {
    if (savingShare) return;
    setSavingShare(true);
    try {
      await setShareStats(!shareStats);
      toast.success(
        !shareStats
          ? "Your spending now counts towards the anonymous averages."
          : "You're out of the anonymous comparison.",
      );
    } catch {
      toast.error("Couldn't update that setting.");
    } finally {
      setSavingShare(false);
    }
  };


  useEffect(() => {
    setTheme(getStoredTheme());
  }, []);

  const download = (kind: "csv" | "json") => {
    const data =
      kind === "json"
        ? JSON.stringify({ income, expenses, goals }, null, 2)
        : ["Name,Category,Amount,Date"]
            .concat(expenses.map((e) => `${e.name},${e.category},${e.amount},${e.date}`))
            .join("\n");
    const url = URL.createObjectURL(
      new Blob([data], { type: kind === "json" ? "application/json" : "text/csv" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `spendly-budget.${kind}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageShell
      eyebrow="08 - Settings"
      title="The small switches."
      lede="Appearance, reminders, exports and the reset button you'll want at the start of every month."
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <Card>
          <p className="label-mono text-muted-foreground">Appearance</p>
          <div className="mt-8 flex gap-3">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTheme(t);
                  setStoredTheme(t);
                }}
                className={`label-mono border px-6 py-4 capitalize ${
                  theme === t
                    ? "border-primary text-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                {t} mode
              </button>
            ))}
          </div>
          <p className="mt-6 font-mono text-xs leading-relaxed text-muted-foreground">
            Spendly is designed dark-first; light mode softens the canvas while keeping the mint
            accent.
          </p>
        </Card>

        <Card>
          <p className="label-mono text-muted-foreground">Voice shortcut</p>
          <p className="mt-6 font-mono text-xs leading-relaxed text-muted-foreground">
            Open thespendly.com/voice to add an expense by speaking.
          </p>
          <div className="mt-6 space-y-5 font-mono text-xs leading-relaxed">
            <div>
              <p className="label-mono text-primary">iPhone</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
                <li>Open the Shortcuts app and create a new shortcut.</li>
                <li>Add the "Open URLs" action with thespendly.com/voice.</li>
                <li>Add it to the Home Screen, or assign it to Back Tap or the Action Button.</li>
              </ol>
            </div>
            <div>
              <p className="label-mono text-primary">Samsung / Android</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
                <li>Open thespendly.com/voice in Chrome or Samsung Internet.</li>
                <li>Open the browser menu and choose "Add to Home screen".</li>
              </ol>
            </div>
          </div>
        </Card>

        <Card>
          <p className="label-mono text-muted-foreground">Notifications</p>
          <ul className="mt-8 divide-y divide-border border-y border-border">
            {REMINDERS.map((r) => (
              <li key={r} className="flex items-center justify-between gap-4 py-5">
                <span className="font-display text-lg">{r}</span>
                <button
                  type="button"
                  onClick={() => setReminder(r, !toggles[r])}
                  aria-pressed={toggles[r]}
                  aria-label={`Toggle reminder: ${r}`}
                  className={`h-7 w-14 shrink-0 border transition-colors ${
                    toggles[r] ? "border-primary bg-primary" : "border-border bg-secondary"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 bg-background transition-transform ${
                      toggles[r] ? "translate-x-8" : "translate-x-1"
                    }`}
                  />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-8 border-t border-border pt-6">
            <p className="font-display text-lg">Weekly summary email</p>
            <p className="mt-2 font-mono text-xs leading-relaxed text-muted-foreground">
              Get the last 7 days - income, expenses, net saved and savings-goal progress  - 
              emailed to you now.
            </p>
            <div className="mt-5">
              <ActionButton onClick={() => void emailWeeklySummary()} disabled={!cloud || sendingSummary}>
                {sendingSummary ? "Sending…" : "Email me a weekly summary"}
              </ActionButton>
            </div>
            {!cloud && (
              <p className="mt-4 font-mono text-xs text-muted-foreground">
                Sign in to email yourself a summary.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <p className="label-mono text-muted-foreground">Privacy</p>
          <div className="mt-8 flex items-start justify-between gap-6 border-y border-border py-5">
            <div>
              <p className="font-display text-lg">Anonymous spending comparison</p>
              <p className="mt-2 font-mono text-xs leading-relaxed text-muted-foreground">
                Opt in to add your monthly category totals to the anonymous averages shown on the
                dashboard. Only averages are ever shared - never your transactions, name or email.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggleShare()}
              aria-pressed={shareStats}
              aria-label="Toggle anonymous spending comparison"
              disabled={!cloud || savingShare}
              className={`h-7 w-14 shrink-0 border transition-colors disabled:opacity-40 ${
                shareStats ? "border-primary bg-primary" : "border-border bg-secondary"
              }`}
            >
              <span
                className={`block h-5 w-5 bg-background transition-transform ${
                  shareStats ? "translate-x-8" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          {!cloud && (
            <p className="mt-6 font-mono text-xs text-muted-foreground">
              Sign in to join the anonymous comparison.
            </p>
          )}
        </Card>

        <Card>
          <p className="label-mono text-primary">Splurge budget</p>
          <p className="mt-2 font-mono text-xs leading-relaxed text-muted-foreground">
            Money that's meant to be spent - no tracking, no guilt. Use it on whatever you want,
            whenever you want, until it resets. Pick an amount and how often it refills; it resets
            on schedule instead of rolling over.
          </p>


          <div className="mt-8 flex items-start justify-between gap-6 border-y border-border py-5">
            <p className="font-display text-lg">Use a splurge budget</p>
            <button
              type="button"
              onClick={() => setSplurge({ ...splurge, enabled: !splurge.enabled })}
              aria-pressed={splurge.enabled}
              aria-label="Toggle splurge budget"
              className={`h-7 w-14 shrink-0 border transition-colors ${
                splurge.enabled ? "border-primary bg-primary" : "border-border bg-secondary"
              }`}
            >
              <span
                className={`block h-5 w-5 bg-background transition-transform ${
                  splurge.enabled ? "translate-x-8" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label-mono text-muted-foreground">Amount (₹)</span>
              <input
                type="number"
                value={splurge.amount || ""}
                placeholder="500"
                onChange={(e) => setSplurge({ ...splurge, amount: Number(e.target.value) || 0 })}
                className="mt-3 w-full border border-border bg-background px-4 py-3 font-display text-lg text-foreground outline-none focus:border-primary"
              />
            </label>
            <div>
              <span className="label-mono text-muted-foreground">Resets</span>
              <div className="mt-3 flex gap-3">
                {(["weekly", "monthly"] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setSplurge({ ...splurge, period: p })}
                    className={`label-mono border px-5 py-3 capitalize ${
                      splurge.period === p
                        ? "border-primary text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-6 font-mono text-xs text-muted-foreground">
            {splurge.enabled
              ? `${inr(splurge.left)} of ${inr(splurge.amount)} left ${splurge.periodLabel} · ${splurge.countdownLabel.toLowerCase()} (${splurge.resetsLabel})`
              : "Turn this on to see it on your dashboard and log against it."}
          </p>
          <p className="mt-2 font-mono text-xs text-muted-foreground">{splurge.caption}</p>

        </Card>


        <Card>
          <p className="label-mono text-muted-foreground">Data management</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ActionButton onClick={() => download("csv")}>Export CSV</ActionButton>
            <ActionButton variant="ghost" onClick={() => download("json")}>
              Export JSON
            </ActionButton>
            <ActionButton variant="ghost" onClick={() => window.print()}>
              Export PDF
            </ActionButton>
          </div>
          <div className="mt-8 border-t border-border pt-6">
            <ActionButton
              variant="ghost"
              onClick={() => {
                if (confirm("Reset this month's expenses and start fresh?")) reset();
              }}
            >
              Reset month
            </ActionButton>
          </div>
        </Card>

        <Card>
          <p className="label-mono text-muted-foreground">Security</p>
          <ul className="mt-8 divide-y divide-border border-y border-border">
            {["Change password", "Log out", "Delete account"].map((s) => (
              <li key={s} className="py-5 font-display text-lg text-muted-foreground">
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-6 font-mono text-xs leading-relaxed text-muted-foreground">
            Accounts arrive with the hosted version - today your budget stays on this device only.
          </p>
        </Card>
      </div>
    </PageShell>
  );
}
