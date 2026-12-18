import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";

import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteFooter, SiteHeader } from "./site-chrome";
import { Button } from "./ui/button";

export const ERROR_PAGES = {
  400: {
    title: "Bad request",
    message: "Something about that request didn't look right.",
  },
  401: {
    title: "Sign in required",
    message: "You need to sign in to see this page.",
  },
  403: {
    title: "Access denied",
    message: "You don't have access to this page.",
  },
  404: {
    title: "Page not found",
    message: "We couldn't find the page you're looking for.",
  },
  408: {
    title: "Request timed out",
    message: "That took too long. Please try again.",
  },
  429: {
    title: "Too many requests",
    message: "You've made too many requests. Please wait a moment and try again.",
  },
  500: {
    title: "Something went wrong",
    message: "Something went wrong on our end.",
  },
  502: {
    title: "Connection trouble",
    message: "We're having trouble connecting right now.",
  },
  503: {
    title: "Temporarily unavailable",
    message: "Spendly is temporarily down for maintenance. Please check back soon.",
  },
  504: {
    title: "Server timed out",
    message: "The server took too long to respond.",
  },
} as const;

export type ErrorStatus = keyof typeof ERROR_PAGES;

const retryableStatuses = new Set<ErrorStatus>([408, 429, 500, 502, 503, 504]);

export function isErrorStatus(value: string): value is `${ErrorStatus}` {
  return Object.hasOwn(ERROR_PAGES, value);
}

export function SpendlyErrorPage({
  status,
  onRetry,
}: {
  status: ErrorStatus;
  onRetry?: () => void;
}) {
  const content = ERROR_PAGES[status];
  const showRetry = retryableStatuses.has(status);

  return (
    <div className="flex min-h-screen flex-col grid-bg">
      <SiteHeader />
      <main className="public-shell mx-auto flex w-full max-w-[110rem] flex-1 items-center px-6 py-16 lg:px-12 lg:py-24">
        <section className="w-full border-y border-border py-14 sm:py-20 lg:grid lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:items-end lg:gap-16 lg:py-24">
          <p className="font-display text-[clamp(7rem,16vw,13rem)] font-bold leading-[0.72] text-primary">
            {status}
          </p>

          <div className="mt-12 max-w-2xl lg:mt-0 lg:pb-2">
            <p className="label-mono text-primary">Spendly / Error</p>
            <h1 className="mt-5 font-display text-4xl font-bold sm:text-5xl lg:text-6xl">
              {content.title}
            </h1>
            <p className="mt-5 font-serif text-xl leading-relaxed text-muted-foreground sm:text-2xl">
              {content.message}
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              {status === 401 && (
                <Button asChild size="lg" className="font-mono text-xs uppercase tracking-[0.14em]">
                  <Link to="/auth">Sign in</Link>
                </Button>
              )}

              {showRetry && (
                <Button
                  size="lg"
                  onClick={onRetry ?? (() => window.location.reload())}
                  className="font-mono text-xs uppercase tracking-[0.14em]"
                >
                  <RefreshCw aria-hidden="true" />
                  Try again
                </Button>
              )}

              <Button
                asChild
                size="lg"
                variant={status === 401 || showRetry ? "outline" : "default"}
                className="font-mono text-xs uppercase tracking-[0.14em]"
              >
                <Link to="/">
                  <ArrowLeft aria-hidden="true" />
                  Go home
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

export function SpendlyNotFoundPage() {
  return <SpendlyErrorPage status={404} />;
}

export function SpendlyErrorBoundary({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const routeError = error instanceof Error ? error : new Error(String(error));
  const isCancelledNavigation =
    routeError.name === "AbortError" || /^(aborted|aborterror)$/i.test(routeError.message.trim());

  useEffect(() => {
    reportLovableError(routeError, { boundary: "tanstack_error_component" });
    if (!isCancelledNavigation) return;

    const retry = window.setTimeout(() => {
      void router.invalidate().finally(reset);
    }, 0);
    return () => window.clearTimeout(retry);
  }, [routeError, isCancelledNavigation, reset, router]);

  if (isCancelledNavigation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <p className="text-sm text-muted-foreground">Reloading Spendly...</p>
      </div>
    );
  }

  return (
    <SpendlyErrorPage
      status={500}
      onRetry={() => {
        void router.invalidate().finally(reset);
      }}
    />
  );
}