import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader, SiteFooter } from "../components/site-chrome";
import { Card, Field, ActionButton } from "../components/ui-kit";
import { useAuth } from "../lib/auth";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign In or Create Account — Spendly" },
      {
        name: "description",
        content:
          "Create your Spendly account to sync your student budget, expenses, savings goals and monthly history securely across devices.",
      },
      { property: "og:title", content: "Sign In or Create Account — Spendly" },
      {
        property: "og:description",
        content: "Sign in to sync your budget, expenses and savings goals across devices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) void navigate({ to: "/planner" });
  }, [user, navigate]);

  const submit = async () => {
    setMsg(null);
    setBusy(true);
    const res =
      mode === "signin" ? await signIn(email, password) : await signUp(email, password, name);
    setBusy(false);
    if (res.error) setMsg(res.error);
    else if (mode === "signup") setMsg("Account created. Check your email if confirmation is required.");
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-6 py-24 lg:px-12">
        <p className="label-mono text-muted-foreground">Account</p>
        <h1 className="mt-4 font-display text-5xl font-bold tracking-tight">
          {mode === "signin" ? "Welcome back." : "Start your budget."}
        </h1>
        <p className="mt-4 font-serif text-xl text-muted-foreground">
          Your income, expenses, goals and history stay private to your account.
        </p>

        <Card className="mt-10">
          <div className="flex gap-3">
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`label-mono border px-5 py-3 ${
                  mode === m ? "border-primary text-primary" : "border-border text-muted-foreground"
                }`}
              >
                {m === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          <div className="mt-8 space-y-6">
            {mode === "signup" && (
              <Field label="Name" type="text" value={name} onChange={setName} placeholder="Your name" />
            )}
            <Field
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@college.edu"
            />
            <Field
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
            />
            <ActionButton onClick={submit}>
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </ActionButton>
            {msg && <p className="font-mono text-xs text-muted-foreground">{msg}</p>}
          </div>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
