import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { PageShell } from "../components/ui-kit";
import { VoiceExpensePanel } from "../components/voice-expense";
import { useAuth } from "../lib/auth";

export const Route = createFileRoute("/voice")({
  head: () => ({
    meta: [
      { title: "Add by Voice - Spendly" },
      { name: "description", content: "Speak an expense in any language and Spendly files it for you." },
      { property: "og:title", content: "Add by Voice - Spendly" },
      { property: "og:description", content: "Speak an expense in any language and Spendly files it for you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VoicePage,
});

function VoicePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      window.sessionStorage.setItem("spendly.postAuth", "/voice");
      void navigate({ to: "/auth" });
    } else {
      window.sessionStorage.removeItem("spendly.postAuth");
    }
  }, [user, loading, navigate]);

  return (
    <PageShell eyebrow="Add by voice" title="Say it, file it." lede="Speak one expense in any language. Check it, then save.">
      <div className="mx-auto max-w-md">
        {user ? <VoiceExpensePanel onDone={() => void navigate({ to: "/expenses" })} /> : null}
      </div>
    </PageShell>
  );
}
