import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader, SiteFooter } from "../components/site-chrome";
import { Card, Field, ActionButton } from "../components/ui-kit";
import { useAuth } from "../lib/auth";
import { lovable } from "@/integrations/lovable";
import { useBudget } from "../lib/budget-store";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign In or Create Account - Spendly" },
      {
        name: "description",
        content:
          "Create your Spendly account to sync your budget, expenses, savings goals and monthly history securely across devices.",
      },
      { property: "og:title", content: "Sign In or Create Account - Spendly" },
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

/** Where to land after sign-in: /voice when the voice shortcut sent the user here. */
function postAuthPath(): "/voice" | "/planner" {
  if (typeof window === "undefined") return "/planner";
  return window.sessionStorage.getItem("spendly.postAuth") === "/voice" ? "/voice" : "/planner";
}

function AuthPage() {
  const { signIn, signUp, resendVerification, user } = useAuth();
  const { startGuestBudget } = useBudget();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (user) void navigate({ to: postAuthPath() });
  }, [user, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async () => {
    startGuestBudget();
    setMsg(null);
    setResendMsg(null);
    setBusy(true);
    const res =
      mode === "signin" ? await signIn(email, password) : await signUp(email, password, name);
    setBusy(false);
    if (res.needsVerification) {
      setPendingEmail(email);
      setMsg(
        mode === "signup"
          ? "Account created. Confirm your email address to activate your account."
          : "Your email isn't verified yet. Resend the confirmation link below.",
      );
      return;
    }
    if (res.error) setMsg(res.error);
  };

  const resend = async () => {
    if (!pendingEmail || cooldown > 0) return;
    setResendMsg(null);
    const { error } = await resendVerification(pendingEmail);
    if (error) {
      setResendMsg(error);
      return;
    }
    setCooldown(60);
    setResendMsg(`Verification email sent to ${pendingEmail}.`);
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

          <div className="mt-8">

            <button
              type="button"
              onClick={async () => {
                startGuestBudget();
                setMsg(null);
                const result = await lovable.auth.signInWithOAuth("google", {
                  redirect_uri: `${window.location.origin}${postAuthPath() === "/voice" ? "/voice" : ""}`,
                });
                if (result.error) {
                  setMsg(result.error.message ?? "Google sign-in failed.");
                  return;
                }
                if (result.redirected) return;
                void navigate({ to: postAuthPath() });
              }}
              className="flex w-full items-center justify-center gap-3 border border-border bg-secondary px-5 py-3 font-mono text-xs uppercase tracking-[0.14em] text-foreground transition-opacity hover:opacity-80"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
                <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
              </svg>
              Continue with Google
            </button>
            <button
              type="button"
              onClick={async () => {
                startGuestBudget();
                setMsg(null);
                const result = await lovable.auth.signInWithOAuth("apple", {
                  redirect_uri: `${window.location.origin}${postAuthPath() === "/voice" ? "/voice" : ""}`,
                });
                if (result.error) {
                  setMsg(result.error.message ?? "Apple sign-in failed.");
                  return;
                }
                if (result.redirected) return;
                void navigate({ to: postAuthPath() });
              }}
              className="mt-3 flex w-full items-center justify-center gap-3 border border-border bg-secondary px-5 py-3 font-mono text-xs uppercase tracking-[0.14em] text-foreground transition-opacity hover:opacity-80"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M17.05 20.28c-.98.95-2.05.86-3.08.38-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.38C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8.98-.2 1.92-.86 3.24-.77 1.58.13 2.77.75 3.55 1.9-3.27 1.96-2.5 6.27.52 7.5-.6 1.57-1.36 3.12-2.39 4.54ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
              </svg>
              Continue with Apple
            </button>
            <div className="mt-8 flex items-center gap-4">
              <span className="h-px flex-1 bg-border" />
              <span className="label-mono text-muted-foreground">or</span>
              <span className="h-px flex-1 bg-border" />
            </div>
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
              placeholder="you@example.com"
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
            {mode === "signup" && (
              <p className="font-mono text-xs leading-relaxed text-muted-foreground">
                By creating an account, you agree to our{" "}
                <Link to="/terms" className="text-primary underline underline-offset-4">
                  Terms & Conditions
                </Link>{" "}
                and acknowledge our{" "}
                <Link to="/privacy" className="text-primary underline underline-offset-4">
                  Privacy Policy
                </Link>
                .
              </p>
            )}
            {msg && <p className="font-mono text-xs text-muted-foreground">{msg}</p>}
            {pendingEmail && (
              <div className="border border-primary/40 bg-primary/5 p-5">
                <p className="label-mono text-primary">Verify your email</p>
                <p className="mt-2 font-mono text-xs leading-relaxed text-muted-foreground">
                  We sent a confirmation link to {pendingEmail}. Click it to activate your account,
                  then sign in. Check spam if it hasn't arrived.
                </p>
                <button
                  type="button"
                  onClick={resend}
                  disabled={cooldown > 0}
                  className="label-mono mt-4 border border-border px-5 py-3 text-foreground transition-opacity hover:opacity-80 disabled:opacity-50"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend verification email"}
                </button>
                {resendMsg && (
                  <p className="mt-3 font-mono text-xs text-muted-foreground">{resendMsg}</p>
                )}
              </div>
            )}
          </div>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
