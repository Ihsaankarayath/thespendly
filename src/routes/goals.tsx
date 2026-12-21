import { parseMoneyInput, moneyPercent } from "@/lib/money";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell, Card, Field, ActionButton } from "../components/ui-kit";
import { inr, useBudget } from "../lib/budget-store";
import { GoalDatePicker } from "../components/goal-date-picker";

function displayDeadline(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).toLocaleDateString(
    "en-IN",
    { day: "numeric", month: "long", year: "numeric" },
  );
}

export const Route = createFileRoute("/goals")({
  head: () => ({
    meta: [
      { title: "Savings Goals - Spendly" },
      {
        name: "description",
        content:
          "Set savings goals for a laptop, phone, bike, trip or emergency fund, add a target and deadline, and log progress every month.",
      },
      { property: "og:title", content: "Savings Goals - Spendly" },
      {
        property: "og:description",
        content: "Track savings goals with targets, deadlines and monthly progress.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Goals,
});

function Goals() {
  const { goals, addGoal, contribute, removeGoal, updateGoal, timezone } = useBudget();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDeadline, setEditDeadline] = useState("");

  const create = () => {
    const targetAmount = parseMoneyInput(target) ?? 0;
    if (!name || targetAmount <= 0) return;
    addGoal({ name, target: targetAmount, saved: 0, deadline: deadline || "No deadline" });
    setName("");
    setTarget("");
    setDeadline("");
  };


  return (
    <PageShell
      eyebrow="03 - Goals"
      title="Save for the thing."
      lede="A goal without a number is a wish. Give it a target, a date, and a bar that only moves when you actually save."
    >
      <div className="secondary-grid grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <p className="label-mono text-muted-foreground">New goal</p>
          <div className="mt-8 space-y-6">
            <Field
              label="Goal name"
              type="text"
              value={name}
              onChange={setName}
              placeholder="New Laptop"
            />
            <Field
              label="Target amount (₹)"
              value={target}
              onChange={setTarget}
              placeholder="80000"
              min={0}
            />
            <GoalDatePicker
              label="Target date"
              value={deadline}
              onChange={setDeadline}
              timezone={timezone}
            />
            <ActionButton onClick={create}>Add goal</ActionButton>
          </div>
          <p className="mt-10 border-t border-border pt-6 font-mono text-xs leading-relaxed text-muted-foreground">
            Ideas: New Laptop · Phone · Bike · Trip · Emergency Fund
          </p>
        </Card>

        <div className="space-y-6">
          {goals.map((g) => {
            const pct = Math.min(100, moneyPercent(g.saved, g.target));
            return (
              <Card key={g.id}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-2xl font-medium">{g.name}</h3>
                    <p className="label-mono mt-2 text-muted-foreground">
                      Target {inr(g.target)} · {displayDeadline(g.deadline)}
                    </p>
                    {editingId === g.id ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <GoalDatePicker
                          value={editDeadline}
                          onChange={setEditDeadline}
                          timezone={timezone}
                          compact
                        />
                        <button
                          onClick={() => {
                            updateGoal(g.id, { deadline: editDeadline || "No deadline" });
                            setEditingId(null);
                          }}
                          className="label-mono border border-primary px-3 py-2 text-primary"
                        >
                          Save date
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="label-mono px-2 py-2 text-muted-foreground hover:text-foreground"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingId(g.id);
                          setEditDeadline(/^\d{4}-\d{2}-\d{2}$/.test(g.deadline) ? g.deadline : "");
                        }}
                        className="label-mono mt-3 text-muted-foreground underline underline-offset-4 hover:text-primary"
                      >
                        {g.deadline === "No deadline" ? "Set deadline" : "Edit deadline"}
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => removeGoal(g.id)}
                    className="label-mono shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    Remove
                  </button>
                </div>


                <p className="mt-6 font-display text-4xl font-bold text-primary">{inr(g.saved)}</p>
                <div className="mt-4 h-2 w-full bg-secondary">
                  <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted-foreground">
                    {pct.toFixed(0)}% · {inr(Math.max(0, g.target - g.saved))} to go
                  </span>
                  <div className="flex gap-2">
                    {[50000, 100000, 350000].map((amt) => (
                      <button
                        key={amt}
                        onClick={() => contribute(g.id, amt)}
                        className="label-mono border border-border px-3 py-2 text-muted-foreground hover:text-primary"
                      >
                        +{inr(amt)}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
          {goals.length === 0 && (
            <p className="font-serif text-2xl text-muted-foreground">
              No goals yet. Add your first one on the left.
            </p>
          )}
          <div>
            <Link to="/dashboard">
              <ActionButton>See dashboard →</ActionButton>
            </Link>
          </div>
        </div>

      </div>
    </PageShell>
  );
}
