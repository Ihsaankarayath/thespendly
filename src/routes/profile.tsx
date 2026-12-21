import { parseMoneyInput } from "@/lib/money";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageShell, Card, Field, Select, Stat, ActionButton } from "../components/ui-kit";
import { inr, useBudget, type Profile } from "../lib/budget-store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile - Spendly" },
      {
        name: "description",
        content:
          "Store your personal details, financial profile and budgeting preferences so every new month starts pre-filled.",
      },
      { property: "og:title", content: "Profile - Spendly" },
      {
        property: "og:description",
        content: "Save your personal and financial profile so budgets fill themselves in.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { profile, setProfile, saveProfile, income, setIncome, goals, cloud, stats } = useBudget();
  const [draft, setDraft] = useState<Profile>(profile);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(profile);
  const set = (k: keyof Profile) => (v: string) => {
    setSaved(false);
    setDraft((d) => ({ ...d, [k]: v }));
  };
  const setPref = (k: keyof Profile) => (v: string) => {
    const next = { ...profile, [k]: v };
    setProfile(next);
    void saveProfile(next).catch(() => {});
  };
  const setMoney = (k: keyof typeof income) => (v: string) =>
    setIncome({ ...income, [k]: parseMoneyInput(v) ?? 0 });
  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);

  const onSave = async () => {
    setSaving(true);
    try {
      await saveProfile(draft);
      setSaved(true);
      toast.success(cloud ? "Personal information saved" : "Saved on this device");
    } catch {
      toast.error("Couldn't save your details. Please try again.");
    } finally {
      setSaving(false);
    }
  };


  return (
    <PageShell
      eyebrow="07 - Profile"
      title="Set it once."
      lede="Your personal details and typical finances live here, so the planner opens pre-filled every month."
    >
      <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Member since" value={stats.memberSinceLabel} />
        <Stat label="Budgets created" value={String(stats.budgetsCreated)} />
        <Stat label="Saved across goals" value={inr(totalSaved)} accent />
        <Stat label="Savings streak" value={stats.savingsStreakLabel} />
      </div>

      <div className="secondary-grid mt-12 grid gap-10 lg:grid-cols-3">
        <Card>
          <p className="label-mono text-muted-foreground">Personal information</p>
          <div className="mt-8 space-y-6">
            <Field label="Name" type="text" value={draft.name} onChange={set("name")} />
            <Field label="Organisation" type="text" value={draft.college} onChange={set("college")} />
            <Field label="Occupation" type="text" value={draft.course} onChange={set("course")} />
            <Select
              label="Experience"
              value={draft.year}
              onChange={set("year")}
              options={["1st Year", "2nd Year", "3rd Year", "4th Year", "5+ Years"]}
            />
            <Field label="Email" type="email" value={draft.email} onChange={set("email")} />
            <Field label="Phone" type="tel" value={draft.phone} onChange={set("phone")} />
          </div>
          <div className="mt-8 flex items-center gap-4 border-t border-border pt-6">
            <ActionButton onClick={() => void onSave()}>
              {saving ? "Saving…" : "Save details"}
            </ActionButton>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              {saving
                ? "Syncing"
                : dirty
                  ? "Unsaved changes"
                  : saved
                    ? "Saved"
                    : cloud
                      ? "Synced to your account"
                      : "Saved on this device"}
            </span>
          </div>
        </Card>


        <Card>
          <p className="label-mono text-muted-foreground">Financial profile</p>
          <div className="mt-8 space-y-6">
            <Field label="Monthly allowance" value={income.allowance} onChange={setMoney("allowance")} />
            <Field label="Other income" value={income.scholarship} onChange={setMoney("scholarship")} />
            <Field label="Part-time income" value={income.partTime} onChange={setMoney("partTime")} />
            <Field label="From parents" value={income.parents} onChange={setMoney("parents")} />
            <Field
              label="Savings target"
              value={income.savingsTarget}
              onChange={setMoney("savingsTarget")}
            />
          </div>
        </Card>

        <Card>
          <p className="label-mono text-muted-foreground">Budget preferences</p>
          <div className="mt-8 space-y-6">
            <Select
              label="Lifestyle"
              value={profile.lifestyle}
              onChange={setPref("lifestyle")}
              options={["Budget", "Moderate", "Premium"]}
            />
            <Select
              label="Accommodation"
              value={profile.accommodation}
              onChange={setPref("accommodation")}
              options={["Rented Room", "Shared Room", "Shared Flat", "Individual Flat"]}
            />
          </div>
          <p className="mt-10 border-t border-border pt-6 font-serif text-lg text-muted-foreground">
            Preferences save instantly. Personal information saves when you press Save details.
          </p>
        </Card>

      </div>
    </PageShell>
  );
}
