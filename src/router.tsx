import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { SpendlyErrorBoundary, SpendlyNotFoundPage } from "./components/error-page";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: SpendlyErrorBoundary,
    defaultNotFoundComponent: SpendlyNotFoundPage,
  });

  return router;
};
