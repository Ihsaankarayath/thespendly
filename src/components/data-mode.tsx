import { Link } from "@tanstack/react-router";
import { useBudget } from "../lib/budget-store";

export function SampleBudgetBanner() {
  const { mode, startGuestBudget } = useBudget();
  if (mode !== "demo") return null;

  return (
    <div className="border-b border-primary/40 bg-primary/10 px-4 py-3 print:hidden">
      <div className="sample-banner-content mx-auto flex max-w-[398px] flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <p className="font-mono text-xs leading-relaxed text-foreground">
          <strong className="text-primary">Sample budget.</strong> Fictional figures. Changes stay in
          this demo.
        </p>
        <Link
          to="/start"
          onClick={startGuestBudget}
          className="shrink-0 rounded-full bg-primary px-4 py-2 font-mono text-[11px] font-medium tracking-[0.08em] text-primary-foreground"
        >
          Start my own budget
        </Link>
      </div>
    </div>
  );
}

export function GuestImportPrompt() {
  const {
    guestImportCount,
    guestImportBusy,
    guestImportError,
    importGuestBudget,
    dismissGuestImport,
  } = useBudget();
  if (guestImportCount === 0) return null;

  return (
    <aside
      aria-label="Import guest budget"
      className="fixed inset-x-4 bottom-24 z-[80] mx-auto max-w-[398px] rounded-2xl border border-primary/50 bg-card p-5 shadow-2xl print:hidden"
    >
      <p className="label-mono text-primary">Your device budget</p>
      <h2 className="mt-2 font-display text-2xl font-medium">Import my guest budget</h2>
      <p className="mt-2 font-mono text-xs leading-relaxed text-muted-foreground">
        {guestImportCount} {guestImportCount === 1 ? "entry" : "entries"} saved on this device.
        Import them once into this account. Your sample budget is never included.
      </p>
      {guestImportError && (
        <p role="alert" className="mt-3 font-mono text-xs text-destructive">
          {guestImportError}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={guestImportBusy}
          onClick={() => void importGuestBudget()}
          className="rounded-full bg-primary px-5 py-3 font-mono text-xs text-primary-foreground disabled:opacity-50"
        >
          {guestImportBusy ? "Importing…" : "Import my guest budget"}
        </button>
        <button
          type="button"
          disabled={guestImportBusy}
          onClick={dismissGuestImport}
          className="rounded-full border border-border px-5 py-3 font-mono text-xs text-muted-foreground disabled:opacity-50"
        >
          Skip
        </button>
      </div>
    </aside>
  );
}
