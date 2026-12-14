import { Link } from "@tanstack/react-router";

export function VoiceShortcutGuide() {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="font-display text-sm font-semibold">iPhone</p>
        <p className="mt-2 font-display text-xs leading-relaxed text-muted-foreground">
          Shortcuts app → + → Open URLs → paste the link → Add to Home Screen. You can also assign it to the Action Button or Back Tap.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="font-display text-sm font-semibold">Android</p>
        <p className="mt-2 font-display text-xs leading-relaxed text-muted-foreground">
          Open the link in Chrome → browser menu → Add to Home screen.
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 py-2 font-display text-sm">
        <span className="text-muted-foreground">Link</span>
        <Link to="/voice" className="font-semibold text-primary">thespendly.com/voice</Link>
      </div>
    </div>
  );
}
