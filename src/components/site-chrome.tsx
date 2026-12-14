import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "../lib/auth";
import { useBudget } from "../lib/budget-store";

export const NAV = [
  { to: "/", label: "Home" },
  { to: "/planner", label: "Planner" },
  { to: "/expenses", label: "Expenses" },
  { to: "/goals", label: "Goals" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/history", label: "History" },
  { to: "/assistant", label: "AI Assistant" },
  { to: "/profile", label: "Profile" },
  { to: "/settings", label: "Settings" },

] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user, signOut } = useAuth();
  const { startGuestBudget } = useBudget();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur print:hidden">
      <div className="mx-auto grid max-w-[110rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 py-4 lg:px-12">
        <Link to="/" className="min-w-0 font-display text-xl font-bold tracking-tight">
          Spendly<span className="text-primary">.</span>
        </Link>

        <div className="flex shrink-0 items-center gap-6">
          <nav className="hidden shrink-0 items-center gap-6 xl:flex">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`label-mono transition-colors hover:text-primary ${
                  path === item.to ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {user ? (
            <button
              onClick={async () => {
                startGuestBudget();
                await signOut();
                void navigate({ to: "/", replace: true });
              }}
              className="label-mono shrink-0 rounded-full border border-border px-4 py-2 text-muted-foreground hover:text-primary"
            >
              Sign out
            </button>
          ) : (
            <Link
              to="/auth"
              className="label-mono shrink-0 rounded-full border border-primary px-4 py-2 text-primary"
            >
              Sign in
            </Link>
          )}

          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="label-mono shrink-0 rounded-full border border-border px-4 py-2 text-muted-foreground xl:hidden"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>


      {open && (
        <nav className="grid gap-px border-t border-border bg-border sm:grid-cols-2 xl:hidden">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={`label-mono bg-background px-6 py-5 ${
                path === item.to ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const legalLinks = [
    { to: "/faqs", label: "FAQs" },
    { to: "/contact", label: "Contact" },
    { to: "/privacy", label: "Privacy Policy" },
    { to: "/terms", label: "Terms & Conditions" },
  ] as const;

  return (
    <footer className="border-t border-border print:hidden">
      <div className="mx-auto max-w-[110rem] px-6 py-12 lg:px-12">
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <p className="font-display text-2xl font-bold tracking-tight">
              Spendly<span className="text-primary">.</span>
            </p>
            <p className="mt-3 max-w-sm font-serif text-lg text-muted-foreground">
              A budget planner built for Bangalore - plan the month before you live it.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {NAV.slice(1).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="label-mono text-muted-foreground transition-colors hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-5 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="label-mono text-muted-foreground">Spendly · Bangalore · 2026</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-3">
            {legalLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="label-mono text-muted-foreground transition-colors hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
