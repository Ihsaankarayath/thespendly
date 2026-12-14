import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageShell } from "../components/ui-kit";
import { VoiceExpensePanel } from "../components/voice-expense";

export const Route = createFileRoute("/voice")({
  head: () => ({
    meta: [
      { title: "Add by Voice - Spendly" },
      { name: "description", content: "Speak an expense in any language and Spendly files it for you, or enter it manually." },
      { property: "og:title", content: "Add by Voice - Spendly" },
      { property: "og:description", content: "Voice-first expense entry with review and manual fallback." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VoicePage,
});

function VoicePage() {
  const navigate = useNavigate();
  return (
    <PageShell eyebrow="New expense" title="Add by voice">
      <VoiceExpensePanel onDone={() => void navigate({ to: "/dashboard" })} />
    </PageShell>
  );
}
