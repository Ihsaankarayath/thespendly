import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { BudgetProvider } from "../lib/budget-store";
import { AuthProvider } from "../lib/auth";
import { Toaster } from "../components/ui/sonner";
import { SpendlyErrorBoundary, SpendlyNotFoundPage } from "../components/error-page";
import { applyTheme, useResolvedTheme, useTheme } from "../lib/theme";
import { GuestImportPrompt, SampleBudgetBanner } from "../components/data-mode";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: "Spendly" },
      { name: "theme-color", content: "#34D399" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Spendly" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      {
        name: "google-site-verification",
        content: "UBnrNx2n8D29-HSWkK1Razpyz8Cr6-n8cipDhxshboo",
      },
      { property: "og:site_name", content: "Spendly" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              name: "Spendly",
              url: "https://www.thespendly.com",
            },
            {
              "@type": "Organization",
              name: "Spendly",
              url: "https://www.thespendly.com",
              logo: "https://www.thespendly.com/favicon.png",
            },
          ],
        }),
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap",
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      {
        rel: "apple-touch-icon",
        href: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: SpendlyNotFoundPage,
  errorComponent: SpendlyErrorBoundary,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  const theme = useTheme();
  const resolvedTheme = useResolvedTheme();

  useEffect(() => {
    applyTheme(theme);
  }, [theme, resolvedTheme]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BudgetProvider>
          <SampleBudgetBanner />
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
          <GuestImportPrompt />
          <Toaster />
        </BudgetProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
