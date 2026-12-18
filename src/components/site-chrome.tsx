import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "../lib/auth";
import { useBudget } from "../lib/budget-store";
import { AppIcon, type AppIconName } from "./app-icons";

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

const APP_TABS: { to: "/dashboard" | "/analysis" | "/history" | "/more"; label: string; icon: AppIconName }[] = [
  { to: "/dashboard", label: "Home", icon: "home" },
  { to: "/analysis", label: "Analysis", icon: "chart" },
  { to: "/history", label: "Reports", icon: "file" },
  { to: "/more", label: "More", icon: "more" },
];

export function AppBottomNav() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const isActive = (to: string) => {
    if (to === "/dashboard") return path === "/dashboard";
    if (to === "/analysis") return path === "/analysis" || path === "/expenses";
    if (to === "/history") return path === "/history" || path.startsWith("/statement/");
    if (to === "/more") return ["/more", "/goals", "/planner", "/assistant", "/profile", "/settings"].includes(path);
    return path === to;
  };
  const tab = (item: (typeof APP_TABS)[number]) => (
    <Link
      key={item.to}
      to={item.to}
      aria-current={isActive(item.to) ? "page" : undefined}
      className={`app-nav-item flex flex-1 flex-col items-center gap-1 px-1 py-1 font-display text-[11px] ${isActive(item.to) ? "font-bold text-foreground" : "text-muted-foreground"}`}
    >
      <AppIcon name={item.icon} className="h-6 w-6" />
      {item.label}
    </Link>
  );

  return (
    <nav aria-label="Budget navigation" className="app-navigation fixed bottom-0 left-1/2 z-50 flex w-full max-w-[430px] -translate-x-1/2 items-end justify-around border-x border-t border-border bg-card px-1.5 pb-[calc(8px+env(safe-area-inset-bottom))] pt-2 print:hidden">
      {APP_TABS.slice(0, 2).map(tab)}
      <Link to="/voice" aria-label="Add an expense" className="app-nav-add mx-2 -mt-8 grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full bg-foreground text-3xl text-background shadow-xl">
        +
      </Link>
      {APP_TABS.slice(2).map(tab)}
    </nav>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user, signOut } = useAuth();
  const { startGuestBudget } = useBudget();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur print:hidden">
      <div className="public-shell mx-auto grid max-w-[110rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 py-4 lg:px-12">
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
      <div className="public-shell mx-auto max-w-[110rem] px-6 py-12 lg:px-12">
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
