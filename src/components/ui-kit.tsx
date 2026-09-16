import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "./site-chrome";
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
  return (
    <div className="min-h-screen grid-bg">
      <SiteHeader />
      <main className="mx-auto max-w-[110rem] px-6 py-16 lg:px-12 lg:py-24">
        <MonthRolloverNotice />
        <p className="label-mono text-primary print:hidden">{eyebrow}</p>

        <h1 className="mt-5 font-display text-5xl font-bold tracking-tighter sm:text-6xl lg:text-8xl print:mt-0 print:text-2xl">
          {title}
        </h1>
        {lede && (
          <p className="mt-6 max-w-3xl font-serif text-xl leading-relaxed text-muted-foreground lg:text-2xl print:hidden">
            {lede}
          </p>
        )}
        <div className="mt-16 print:mt-6">{children}</div>
      </main>

      <SiteFooter />
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`border border-border bg-card p-7 ${className}`}>{children}</div>;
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
  // Show 0 as a grey placeholder, not a real editable value
  const displayValue = isNumber && (value === 0 || value === "0") ? "" : value;
  return (
    <label className="block">
      <span className="label-mono text-muted-foreground">{label}</span>
      <input
        type={type}
        min={min}
        value={displayValue}
        placeholder={placeholder ?? (isNumber ? "0" : undefined)}
        onChange={(e) => onChange(e.target.value)}
        className="mt-3 w-full border border-border bg-secondary px-4 py-3 font-display text-lg text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"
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
  const inputId = `select-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <label className="block">
      <span id={`${inputId}-label`} className="label-mono text-muted-foreground">{label}</span>
      <select
        aria-labelledby={`${inputId}-label`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-3 w-full border border-border bg-secondary px-4 py-3 font-display text-lg text-foreground outline-none focus:border-primary"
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
    "inline-flex items-center gap-2 px-6 py-3 font-mono text-xs uppercase tracking-[0.14em] transition-opacity hover:opacity-80 disabled:opacity-50";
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
