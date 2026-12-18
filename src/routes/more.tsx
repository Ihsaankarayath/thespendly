import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell } from "../components/ui-kit";
import { AppIcon, type AppIconName } from "../components/app-icons";
import { AppearanceControl } from "../components/appearance";
import { VoiceShortcutGuide } from "../components/voice-shortcut-guide";
import { useAuth } from "../lib/auth";
import { useBudget } from "../lib/budget-store";

export const Route = createFileRoute("/more")({
  head: () => ({
    meta: [
      { title: "More - Spendly" },
      { name: "description", content: "Open goals, planner, expenses, AI guidance, profile and settings, manage appearance and switch device budgets." },
      { property: "og:title", content: "More - Spendly" },
      { property: "og:description", content: "All Spendly tools, appearance controls and budget spaces in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: More,
});

const ROWS: { to: "/goals" | "/planner" | "/expenses" | "/assistant" | "/profile" | "/settings"; label: string; icon: AppIconName }[] = [
  { to: "/goals", label: "Goals", icon: "target" },
  { to: "/planner", label: "Planner", icon: "calendar" },
  { to: "/expenses", label: "Expenses", icon: "receipt" },
  { to: "/assistant", label: "AI assistant", icon: "spark" },
  { to: "/profile", label: "Profile", icon: "user" },
  { to: "/settings", label: "Settings", icon: "gear" },
];

function More() {
  const { startDemo, startGuestBudget, mode, cloud } = useBudget();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [shortcutOpen, setShortcutOpen] = useState(false);

  return (
    <PageShell eyebrow="Your Spendly" title="More">
      <button type="button" onClick={() => setShortcutOpen((value) => !value)} className="mb-3.5 flex w-full items-center gap-3 rounded-[22px] border border-border bg-card p-4 text-left">
        <span className="voice-orb voice-orb-small h-11 w-11 shrink-0 rounded-full" />
        <span className="min-w-0 flex-1"><strong className="block font-display text-sm">Voice shortcut</strong><span className="mt-1 block font-display text-xs text-muted-foreground">Add expenses by voice from your home screen</span></span>
        <span className="text-muted-foreground">›</span>
      </button>
      {shortcutOpen && <div className="responsive-overlay" onKeyDown={(event) => { if (event.key === "Escape") setShortcutOpen(false); }}><div className="responsive-overlay-card mb-3.5"><button type="button" onClick={() => setShortcutOpen(false)} className="overlay-close font-mono text-xs text-muted-foreground">Close</button><VoiceShortcutGuide /></div></div>}

      <div className="more-grid">
      <section className="mb-5 rounded-[22px] border border-border bg-card px-4 py-1">
        {ROWS.map((row) => (
          <Link key={row.to} to={row.to} className="flex items-center gap-3 border-t border-border py-3 first:border-0">
            <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl bg-background text-muted-foreground"><AppIcon name={row.icon} className="h-[21px] w-[21px]" /></span>
            <span className="flex-1 font-display text-sm font-semibold">{row.label}</span>
            <span className="text-muted-foreground">›</span>
          </Link>
        ))}
      </section>

      <div>
      <p className="mb-2 px-1 font-display text-[13px] text-muted-foreground">Appearance</p>
      <div className="mb-5"><AppearanceControl /></div>

      <p className="mb-2 px-1 font-display text-[13px] text-muted-foreground">Budgets on this device</p>
      <section className="mb-4 rounded-[22px] border border-border bg-card px-4 py-1">
        <button type="button" onClick={() => { startDemo(); void navigate({ to: "/dashboard" }); }} className="flex w-full items-center gap-3 border-b border-border py-3 text-left">
          <span className="grid h-[38px] w-[38px] place-items-center rounded-xl bg-background text-muted-foreground"><AppIcon name="flask" className="h-[21px] w-[21px]" /></span>
          <span className="flex-1"><strong className="block font-display text-sm">Explore a sample budget</strong><span className="font-display text-xs text-muted-foreground">Fictional figures</span></span>
          {mode === "demo" && <span className="rounded-full bg-primary/10 px-2.5 py-1 font-mono text-[10px] text-primary">Open</span>}
        </button>
        <button type="button" onClick={() => { startGuestBudget(); void navigate({ to: "/dashboard" }); }} className="flex w-full items-center gap-3 py-3 text-left">
          <span className="grid h-[38px] w-[38px] place-items-center rounded-xl bg-background text-muted-foreground"><AppIcon name="wallet" className="h-[21px] w-[21px]" /></span>
          <span className="flex-1"><strong className="block font-display text-sm">My budget</strong><span className="font-display text-xs text-muted-foreground">{cloud ? "Signed-in account" : "Saved on this device"}</span></span>
          {mode !== "demo" && <span className="rounded-full bg-primary/10 px-2.5 py-1 font-mono text-[10px] text-primary">Open</span>}
        </button>
      </section>

      {cloud ? (
        <button type="button" onClick={async () => { startGuestBudget(); await signOut(); void navigate({ to: "/", replace: true }); }} className="w-full rounded-full border border-border px-5 py-3.5 font-display text-sm font-semibold text-muted-foreground">Sign out</button>
      ) : (
        <Link to="/" className="block rounded-full border border-border px-5 py-3.5 text-center font-display text-sm font-semibold text-muted-foreground">Back to start</Link>
      )}
      </div>
      </div>
    </PageShell>
  );
}
