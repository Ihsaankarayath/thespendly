import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { moneyInput, parseMoneyInput, sanitizeMoneyInput } from "@/lib/money";
import { useRouterState } from "@tanstack/react-router";
import { AppBottomNav, SiteFooter, SiteHeader } from "./site-chrome";
import { MonthRolloverNotice } from "./month-rollover-notice";

export function PageShell({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const publicPage = path === "/faqs" || path === "/contact";

  if (publicPage) {
    return (
      <div className="min-h-screen grid-bg">
        <SiteHeader />
        <main className="public-shell mx-auto max-w-[110rem] px-6 py-16 lg:px-12 lg:py-24">
          <p className="label-mono text-primary">{eyebrow}</p>
          <h1 className="mt-5 font-display text-5xl font-bold tracking-tighter sm:text-6xl">{title}</h1>
          {lede && <p className="mt-6 max-w-3xl font-serif text-xl leading-relaxed text-muted-foreground">{lede}</p>}
          <div className="mt-16">{children}</div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className={`app-frame min-h-screen bg-background ${path === "/voice" ? "voice-page-frame" : ""}`}>
      <main className="app-shell mx-auto min-h-screen w-full max-w-[430px] border-x border-border px-[18px] pb-32 pt-[18px] print:max-w-none print:border-0 print:px-0 print:pb-0">
        <MonthRolloverNotice />
        <header className="mb-5 print:mb-4">
          <p className="label-mono text-primary print:hidden">{eyebrow}</p>
          <h1 className="mt-2 font-display text-[28px] font-bold leading-tight tracking-tight print:mt-0 print:text-2xl">{title}</h1>
          {lede && <p className="mt-2 font-display text-[13px] leading-relaxed text-muted-foreground print:hidden">{lede}</p>}
        </header>
        {children}
      </main>
      <AppBottomNav />
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[22px] border border-border bg-card p-4 ${className}`}>{children}</div>;
}

export function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="bg-background px-7 py-10">
      <p className="label-mono text-muted-foreground">{label}</p>
      <p
        className={`mt-4 font-display text-4xl font-bold tracking-tight ${
          accent ? "text-primary" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  type = "number",
  placeholder,
  min,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  min?: number;
}) {
  const isNumber = type === "number";
  const [amountDraft, setAmountDraft] = useState(typeof value === "number" ? moneyInput(value) : value);
  useEffect(() => {
    if (isNumber && typeof value === "number") setAmountDraft((current) =>
      (parseMoneyInput(current) ?? 0) === value ? current : moneyInput(value));
  }, [value, isNumber]);
  const displayValue = isNumber && typeof value === "number" ? amountDraft : value;
  return (
    <label className="block">
      <span className="label-mono text-muted-foreground">{label}</span>
      <input
        type={isNumber ? "text" : type}
        inputMode={isNumber ? "decimal" : undefined}
        min={min}
        value={displayValue}
        placeholder={placeholder ?? (isNumber ? "0" : undefined)}
        onChange={(e) => {
          const next = isNumber ? sanitizeMoneyInput(e.target.value) : e.target.value;
          if (isNumber) setAmountDraft(next);
          onChange(next);
        }}
        className="mt-2 w-full rounded-[14px] border border-border bg-card px-3.5 py-3 font-display text-base text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"
      />
    </label>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="block">
      <span className="label-mono text-muted-foreground">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-[14px] border border-border bg-card px-3.5 py-3 font-display text-base text-foreground outline-none focus:border-primary"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ActionButton({
  children,
  onClick,
  variant = "solid",
  type = "button",
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "solid" | "ghost";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 font-display text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-50";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={
        variant === "solid"
          ? `${base} bg-primary text-primary-foreground`
          : `${base} border border-border text-muted-foreground`
      }
    >

      {children}
    </button>
  );
}

export function StatusPill({ label, tone }: { label: string; tone: "good" | "warn" | "bad" }) {
  const color =
    tone === "good" ? "text-primary" : tone === "warn" ? "text-foreground" : "text-destructive";
  return (
    <span className={`label-mono inline-flex items-center gap-2 ${color}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
