import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Home,
  UtensilsCrossed,
  Bus,
  ReceiptText,
  GraduationCap,
  User,
  Clapperboard,
  Siren,
  Sparkles,
  Wallet,
  Pencil,
  CalendarPlus,
  Dumbbell,
  Trophy,
  Mic,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "../components/ui/dialog";
import { VoiceExpensePanel } from "../components/voice-expense";
import { PageShell, Card, Field, Select, ActionButton } from "../components/ui-kit";
import { CATEGORIES, CATEGORY_NAMES, SPLURGE_CATEGORY, inr, useBudget } from "../lib/budget-store";
import { groupByDay, shiftDay } from "../lib/expense-days";
import { PastExpenseDatePicker } from "../components/past-expense-date-picker";

const QUICK_ICONS: Record<string, typeof Wallet> = {
  Accommodation: Home,
  Food: UtensilsCrossed,
  Transport: Bus,
  Bills: ReceiptText,
  Education: GraduationCap,
  Personal: User,
  Entertainment: Clapperboard,
  Emergency: Siren,
  Fitness: Dumbbell,
  Sports: Trophy,
  [SPLURGE_CATEGORY]: Sparkles,
};


export const Route = createFileRoute("/expenses")({
  head: () => ({
    meta: [
      { title: "Expense Categories - Spendly" },
      {
        name: "description",
        content:
          "Record spending across accommodation, food, transport, bills, education, personal, entertainment, emergency and fitness. Add, edit, delete and search every expense.",
      },
      { property: "og:title", content: "Expense Categories - Spendly" },
      {
        property: "og:description",
        content: "Track your spending across every category with full add, edit and search.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Expenses,
});

function Expenses() {
  const {
    monthExpenses: expenses,
    addExpense,
    updateExpense,
    removeExpense,
    totalExpenses,
    todayKey,
    timezone,
    splurge,
  } = useBudget();
  const [voiceOpen, setVoiceOpen] = useState(false);

  const [category, setCategory] = useState(CATEGORY_NAMES[0]);
  const [name, setName] = useState(CATEGORIES[CATEGORY_NAMES[0]][0]);
  const [amount, setAmount] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All categories");
  const [editing, setEditing] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] = useState(CATEGORY_NAMES[0]);
  const [editName, setEditName] = useState(CATEGORIES[CATEGORY_NAMES[0]][0]);
  const [quickCategory, setQuickCategory] = useState(CATEGORY_NAMES[0]);
  const [quickAmount, setQuickAmount] = useState("");
  const [dayAdd, setDayAdd] = useState<string | null>(null);
  const [dayCategory, setDayCategory] = useState(CATEGORY_NAMES[0]);
  const [dayName, setDayName] = useState(CATEGORIES[CATEGORY_NAMES[0]][0]);
  const [dayAmount, setDayAmount] = useState("");
  const [showAllDays, setShowAllDays] = useState(false);
  const [showMissingDate, setShowMissingDate] = useState(false);
  const [missingDate, setMissingDate] = useState("");
  const [missingCategory, setMissingCategory] = useState(CATEGORY_NAMES[0]);
  const [missingName, setMissingName] = useState(CATEGORIES[CATEGORY_NAMES[0]][0]);
  const [missingAmount, setMissingAmount] = useState("");
  const [savingMissingDate, setSavingMissingDate] = useState(false);



  const submitDay = async (dayKey: string) => {
    const value = Number(dayAmount);
    if (!value) return;
    const saved = await addExpense({ name: dayName, category: dayCategory, amount: value, date: dayKey });
    if (!saved) return;
    setDayAmount("");
    setDayAdd(null);
  };


  const quickSubmit = () => {
    const value = Number(quickAmount);
    if (!value) return;
    addExpense({
      name: "General",
      category: quickCategory,
      amount: value,
      date: todayKey,
    });
    setQuickAmount("");
  };

  const submitMissingDate = async () => {
    const value = Number(missingAmount);
    if (!missingDate || value <= 0 || savingMissingDate) return;
    setSavingMissingDate(true);
    const saved = await addExpense({
      name: missingName,
      category: missingCategory,
      amount: value,
      date: missingDate,
    });
    setSavingMissingDate(false);
    if (!saved) return;
    setShowAllDays(true);
    setShowMissingDate(false);
    setMissingDate("");
    setMissingAmount("");
  };


  const filtered = useMemo(
    () =>
      expenses.filter(
        (e) =>
          (filter === "All categories" || e.category === filter) &&
          (e.name.toLowerCase().includes(query.toLowerCase()) ||
            e.category.toLowerCase().includes(query.toLowerCase())),
      ),
    [expenses, query, filter],
  );

  const days = useMemo(() => groupByDay(filtered, todayKey), [filtered, todayKey]);

  const yesterdayKey = shiftDay(todayKey, -1);
  const visibleDays = days.filter((d) => d.key === todayKey || d.key === yesterdayKey);
  const hiddenDays = days.filter((d) => d.key !== todayKey && d.key !== yesterdayKey);
  const displayDays = showAllDays ? days : visibleDays;



  const submit = () => {
    const value = Number(amount);
    if (!value) return;
    addExpense({
      name,
      category,
      amount: value,
      date: todayKey,
    });
    setAmount("");
  };

  return (
    <PageShell
      eyebrow="02 - Expenses"
      title="Every rupee, filed."
      lede="Every category, each with the sub-categories you actually use. Add what you plan to spend, correct it when reality disagrees."
    >
      <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-6">
        <button
          type="button"
          onClick={() => setVoiceOpen(true)}
          className="flex w-full items-center justify-center gap-3 border border-primary bg-primary px-5 py-4 font-mono text-xs uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-85"
        >
          <Mic size={16} /> Add by voice
        </button>
        <Dialog open={voiceOpen} onOpenChange={setVoiceOpen}>
          <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto border-none bg-transparent p-0 shadow-none">
            <DialogTitle className="sr-only">Add by voice</DialogTitle>
            <VoiceExpensePanel onDone={() => setVoiceOpen(false)} />
          </DialogContent>
        </Dialog>
        <div className="border border-primary/40 bg-secondary/40 p-5">
          <p className="label-mono text-primary">Quick add</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {CATEGORY_NAMES.map((c) => {
              const Icon = QUICK_ICONS[c] ?? Wallet;
              const active = quickCategory === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setQuickCategory(c)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                  }`}
                >
                  <Icon size={14} />
                  {c}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <input
              type="number"
              value={quickAmount}
              placeholder="Amount (₹)"
              onChange={(e) => setQuickAmount(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && quickSubmit()}
              className="w-full border border-border bg-background px-4 py-3 font-display text-lg text-foreground outline-none focus:border-primary"
            />
            <ActionButton onClick={quickSubmit}>Add</ActionButton>
          </div>
          {splurge.enabled && quickCategory === SPLURGE_CATEGORY && (
            <p className="mt-4 font-mono text-xs text-muted-foreground">
              {splurge.caption} {inr(splurge.left)} left {splurge.periodLabel} ·{" "}
              {splurge.countdownLabel.toLowerCase()}.
            </p>
          )}
        </div>


        <Card>

          <p className="label-mono text-muted-foreground">Add an expense</p>
          <div className="mt-8 space-y-6">
            <Select
              label="Category"
              value={category}
              onChange={(v) => {
                setCategory(v);
                setName(CATEGORIES[v][0]);
              }}
              options={CATEGORY_NAMES}
            />
            <Select
              label="Sub-category"
              value={name}
              onChange={setName}
              options={CATEGORIES[category]}
            />
            <Field label="Amount (₹)" value={amount} onChange={setAmount} placeholder="0" />
            <ActionButton onClick={submit}>Add expense</ActionButton>
          </div>

          <div className="mt-10 border-t border-border pt-8">
            <p className="label-mono text-muted-foreground">Category totals</p>
            <ul className="mt-6 space-y-3">
              {CATEGORY_NAMES.map((c) => {
                const total = expenses
                  .filter((e) => e.category === c)
                  .reduce((s, e) => s + e.amount, 0);
                return (
                  <li key={c} className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-sm text-muted-foreground">{c}</span>
                    <span className="font-display">{inr(total)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>
        </div>



        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Search" type="text" value={query} onChange={setQuery} placeholder="Mess, Metro…" />
            <Select
              label="Filter"
              value={filter}
              onChange={setFilter}
              options={["All categories", ...CATEGORY_NAMES]}
            />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <p className="label-mono text-muted-foreground">Daily breakdown</p>
            <ActionButton
              variant="ghost"
              onClick={() => setShowMissingDate((visible) => !visible)}
            >
              <CalendarPlus size={15} />
              {showMissingDate ? "Cancel" : "Add a past date"}
            </ActionButton>
          </div>

          {showMissingDate && (
            <div
              data-testid="missing-date-form"
              className="grid gap-4 border-b border-border bg-secondary/30 p-5 sm:grid-cols-2"
            >
              <PastExpenseDatePicker
                value={missingDate}
                onChange={setMissingDate}
                timezone={timezone}
              />
              <Select
                label="Category"
                value={missingCategory}
                onChange={(value) => {
                  setMissingCategory(value);
                  setMissingName(CATEGORIES[value][0]);
                }}
                options={CATEGORY_NAMES}
              />
              <Select
                label="Sub-category"
                value={missingName}
                onChange={setMissingName}
                options={CATEGORIES[missingCategory]}
              />
              <Field
                label="Amount (₹)"
                value={missingAmount}
                onChange={setMissingAmount}
                placeholder="0"
                min={0}
              />
              <div className="sm:col-span-2">
                <ActionButton
                  onClick={submitMissingDate}
                  disabled={!missingDate || Number(missingAmount) <= 0 || savingMissingDate}
                >
                  {savingMissingDate ? "Saving…" : "Add expense"}
                </ActionButton>
              </div>
            </div>
          )}

          <div>
            {filtered.length === 0 && (
              <p className="py-10 font-serif text-xl text-muted-foreground">
                No expenses match. Add one on the left.
              </p>
            )}
            {displayDays.map((day) => (
              <section key={day.key} className="pt-8 first:pt-6">
                <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                  <h2 className="label-mono text-primary">{day.label}</h2>
                  <span className="flex items-baseline gap-2">
                    <span className="font-display text-2xl font-bold">{inr(day.total)}</span>
                    {day.key !== todayKey && (
                      <button
                        type="button"
                        aria-label={`Add an expense to ${day.label}`}
                        title="Add a missed expense to this day"
                        onClick={() => {
                          setDayAdd(dayAdd === day.key ? null : day.key);
                          setDayAmount("");
                        }}
                        className="text-primary transition-opacity hover:opacity-70"
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                  </span>
                </div>
                {dayAdd === day.key && (
                  <div className="grid gap-3 border-b border-border/60 bg-secondary/30 p-4 sm:grid-cols-[1fr_1fr_auto_auto]">
                    <select
                      value={dayCategory}
                      onChange={(ev) => {
                        setDayCategory(ev.target.value);
                        setDayName(CATEGORIES[ev.target.value][0]);
                      }}
                      className="border border-border bg-background px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-foreground outline-none focus:border-primary"
                    >
                      {CATEGORY_NAMES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      value={dayName}
                      onChange={(ev) => setDayName(ev.target.value)}
                      className="border border-border bg-background px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-foreground outline-none focus:border-primary"
                    >
                      {CATEGORIES[dayCategory].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={dayAmount}
                      placeholder="0"
                      onChange={(ev) => setDayAmount(ev.target.value)}
                      onKeyDown={(ev) => {
                        if (ev.key === "Enter") void submitDay(day.key);
                      }}
                      className="w-28 border border-border bg-background px-3 py-2 font-display text-lg text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"
                    />
                    <ActionButton onClick={() => void submitDay(day.key)}>Add</ActionButton>
                  </div>
                )}

                {day.items.map((e) => (
                  <div
                    key={e.id}
                    className="border-b border-border/60 py-5 pl-4"
                  >
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                      <div className="min-w-0">
                        <p className="truncate font-display text-lg">{e.name}</p>
                        <p className="label-mono text-muted-foreground">{e.category}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-4">
                        <span className="font-display text-xl">{inr(e.amount)}</span>
                        {editing !== e.id && (
                          <button
                            onClick={() => {
                              setEditing(e.id);
                              setEditAmount(String(e.amount));
                              setEditCategory(e.category);
                              setEditName(e.name);
                            }}
                            className="label-mono text-muted-foreground hover:text-primary"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          onClick={() => removeExpense(e.id)}
                          className="label-mono text-muted-foreground hover:text-destructive"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {editing === e.id && (
                      <div className="mt-4 grid gap-3 border border-border/60 bg-secondary/30 p-4 sm:grid-cols-[1fr_1fr_auto_auto_auto]">
                        <select
                          aria-label="Category"
                          value={editCategory}
                          onChange={(ev) => {
                            setEditCategory(ev.target.value);
                            setEditName(CATEGORIES[ev.target.value][0]);
                          }}
                          className="border border-border bg-background px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-foreground outline-none focus:border-primary"
                        >
                          {CATEGORY_NAMES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Sub-category"
                          value={editName}
                          onChange={(ev) => setEditName(ev.target.value)}
                          className="border border-border bg-background px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-foreground outline-none focus:border-primary"
                        >
                          {Array.from(
                            new Set([...(CATEGORIES[editCategory] ?? []), editName]),
                          ).map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          aria-label="Amount"
                          value={editAmount}
                          onChange={(ev) => setEditAmount(ev.target.value)}
                          className="w-28 border border-border bg-background px-3 py-2 font-display text-lg text-foreground outline-none focus:border-primary"
                        />
                        <ActionButton
                          onClick={() => {
                            updateExpense(e.id, {
                              amount: Number(editAmount) || e.amount,
                              category: editCategory,
                              name: editName,
                            });
                            setEditing(null);
                          }}
                        >
                          Save
                        </ActionButton>
                        <button
                          onClick={() => setEditing(null)}
                          className="label-mono text-muted-foreground hover:text-primary"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))}

              </section>
            ))}
            {hiddenDays.length > 0 && !showAllDays && (
              <div className="pt-8">
                <button
                  type="button"
                  onClick={() => setShowAllDays(true)}
                  className="label-mono text-primary hover:opacity-80"
                >
                  View more
                </button>
              </div>
            )}
          </div>


          <div className="mt-8 flex items-baseline justify-between">
            <span className="label-mono text-muted-foreground">Total spent</span>
            <span className="font-display text-4xl font-bold text-primary">
              {inr(totalExpenses)}
            </span>
          </div>

          <div className="mt-8">
            <Link to="/goals">
              <ActionButton>Set savings goals →</ActionButton>
            </Link>
          </div>

        </div>
      </div>
    </PageShell>
  );
}
