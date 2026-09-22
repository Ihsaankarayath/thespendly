import { createFileRoute, notFound } from "@tanstack/react-router";

import {
  ERROR_PAGES,
  SpendlyErrorPage,
  isErrorStatus,
  type ErrorStatus,
} from "../components/error-page";

export const Route = createFileRoute("/error/$code")({
  beforeLoad: ({ params }) => {
    if (!isErrorStatus(params.code) || params.code === "404") throw notFound();
  },
  head: ({ params }) => {
    const status = isErrorStatus(params.code) ? Number(params.code) as ErrorStatus : 500;
    const content = ERROR_PAGES[status];
    const title = `${status} ${content.title} - Spendly`;

    return {
      meta: [
        { title },
        { name: "description", content: content.message },
        { property: "og:title", content: title },
        { property: "og:description", content: content.message },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ErrorRoute,
});

function ErrorRoute() {
  const { code } = Route.useParams();
  if (!isErrorStatus(code)) return <SpendlyErrorPage status={500} />;

  return <SpendlyErrorPage status={Number(code) as ErrorStatus} />;
}