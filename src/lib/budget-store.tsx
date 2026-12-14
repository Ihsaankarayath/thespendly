import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "./auth";
import { deviceTimeZone, isValidTimeZone, zonedNow, isoDate, monthKey } from "./timezone";
import {
  clearGuestBudget,
  countGuestEntries,
  localBudgetKey,
  type GuestBudgetSnapshot,
} from "./guest-budget";

export type Expense = {
  id: string;
  name: string;
  category: string;
  amount: number;
  date: string;
  /** How the entry was captured from the voice popup; other paths leave it unset. */
  source?: "voice" | "manual";
};

export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  deadline: string;
};

export type Income = {
  allowance: number;
  scholarship: number;
  parents: number;
  partTime: number;
  savingsTarget: number;
};

export type MonthRecord = { month: string; budget: number; expenses: number };
export type CategoryTargets = Record<string, Record<string, number>>;

export { SPLURGE_CATEGORY, CATEGORIES, CATEGORY_NAMES } from "./categories";
import { CATEGORIES, CATEGORY_NAMES, SPLURGE_CATEGORY } from "./categories";


export type SplurgeSettings = {
  enabled: boolean;
  amount: number;
  period: "weekly" | "monthly";
};

export const defaultSplurge: SplurgeSettings = {
  enabled: false,
  amount: 0,
  period: "weekly",
};

const demoSplurge: SplurgeSettings = {
  enabled: true,
  amount: 500,
  period: "weekly",
};

export type SplurgeState = SplurgeSettings & {
  spent: number;
  left: number;
  /** 0..1 of the allowance used this period. */
  used: number;
  periodStart: string;
  /** ISO date the allowance refills on. */
  nextReset: string;
  /** Whole days until the allowance refills (0 = today). */
  daysUntilReset: number;
  /** e.g. "Resets in 3 days" / "Resets tomorrow". */
  countdownLabel: string;
  /** e.g. "resets Monday" / "resets 1 September". */
  resetsLabel: string;
  periodLabel: string;
  /** Subtle caption, e.g. "No guilt spending — resets weekly." */
  caption: string;
};

/** Start of the current splurge period: Monday for weekly, the 1st for monthly. */
function splurgePeriodStart(period: SplurgeSettings["period"], now = new Date()) {
  if (period === "monthly") return new Date(now.getFullYear(), now.getMonth(), 1);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const back = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - back);
  return d;
}

function splurgeNextReset(period: SplurgeSettings["period"], now = new Date()) {
  const start = splurgePeriodStart(period, now);
  return period === "monthly"
    ? new Date(start.getFullYear(), start.getMonth() + 1, 1)
    : new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
}

const INCOME_SOURCE_NAMES: Record<keyof Omit<Income, "savingsTarget">, string> = {
  allowance: "Allowance",
  scholarship: "Scholarship",
  parents: "Money from Parents",
  partTime: "Part-time Income",
};

const emptyIncome: Income = {
  allowance: 0,
  scholarship: 0,
  parents: 0,
  partTime: 0,
  savingsTarget: 0,
};

const demoIncome: Income = {
  allowance: 14000,
  scholarship: 2000,
  parents: 1500,
  partTime: 500,
  savingsTarget: 2400,
};

const demoSeed: { id: string; name: string; category: string; amount: number; day: number }[] = [
  { id: "e1", name: "Rent", category: "Accommodation", amount: 8000, day: 1 },
  { id: "e2", name: "Canteen", category: "Food", amount: 2600, day: 2 },
  { id: "e3", name: "Restaurants", category: "Food", amount: 1400, day: 9 },
  { id: "e4", name: "Metro", category: "Transport", amount: 900, day: 5 },
  { id: "e5", name: "Bus", category: "Transport", amount: 600, day: 12 },
  { id: "e6", name: "Internet", category: "Bills", amount: 500, day: 3 },
  { id: "e7", name: "Books", category: "Education", amount: 700, day: 8 },
  { id: "e8", name: "Movies", category: "Entertainment", amount: 850, day: 15 },
  { id: "e9", name: "Clothes", category: "Personal", amount: 1200, day: 18 },
];

function normalizeExpenseSubcategory(expense: Expense): Expense {
  if (expense.category === "Personal" && expense.name === "Haircut") {
    return { ...expense, name: "Haircut/Beard" };
  }
  if (expense.category === "Transport" && expense.name === "BMTC Bus") {
    return { ...expense, name: "Bus" };
  }
  if (expense.category === "Fitness" && expense.name === "Sports Equipment") {
    return { ...expense, category: "Sports", name: "Equipment & Gear" };
  }
  return expense;
}

/** Demo expenses always land inside the real current month. */
function makeDemoExpenses(now = new Date()): Expense[] {
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return demoSeed.map(({ day, ...e }) => ({
    ...e,
    date: iso(new Date(now.getFullYear(), now.getMonth(), Math.min(day, lastDay))),
  }));
}

const demoGoals: Goal[] = [
  { id: "g1", name: "New Laptop", target: 80000, saved: 28000, deadline: "December 2026" },
  { id: "g2", name: "Emergency Fund", target: 20000, saved: 9500, deadline: "March 2027" },
  { id: "g3", name: "Trip", target: 12000, saved: 4200, deadline: "October 2026" },
];

const DEMO_HISTORY_TOTALS = [15000, 16200, 13500, 14800, 12900, 15600];

/** Demo month-over-month history labelled with the 5 real months before today. */
export function makeHistory(now = new Date()): MonthRecord[] {
  const out: MonthRecord[] = [];
  for (let i = 5; i >= 1; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      month: MONTHS[d.getMonth()],
      budget: 18000,
      expenses: DEMO_HISTORY_TOTALS[(5 - i) % DEMO_HISTORY_TOTALS.length],
    });
  }
  return out;
}

export type Profile = {
  name: string;
  college: string;
  course: string;
  year: string;
  email: string;
  phone: string;
  lifestyle: string;
  accommodation: string;
  /** IANA timezone, e.g. "Asia/Kolkata". Auto-detected from the device. */
  timezone: string;
};

const emptyProfile: Profile = {
  name: "",
  college: "",
  course: "",
  year: "",
  email: "",
  phone: "",
  lifestyle: "",
  accommodation: "",
  timezone: "Asia/Kolkata",
};

const demoProfile: Profile = {
  name: "",
  college: "Example Organisation",
  course: "Sample Occupation",
  year: "2nd Year",
  email: "sample@example.com",
  phone: "+91 90000 00000",
  lifestyle: "Moderate",
  accommodation: "Shared Flat",
  timezone: "Asia/Kolkata",
};

export type PeerAverage = { category: string; average: number; students: number };

export type AccountStats = {
  /** ISO timestamp of when the account was created, or null when unknown. */
  memberSince: string | null;
  memberSinceLabel: string;
  budgetsCreated: number;
  /** Whole months elapsed since signup, counting the signup month. */
  savingsStreak: number;
  savingsStreakLabel: string;
};

const emptyStats: AccountStats = {
  memberSince: null,
  memberSinceLabel: " - ",
  budgetsCreated: 0,
  savingsStreak: 0,
  savingsStreakLabel: " - ",
};

type Store = {
  income: Income;
  setIncome: (i: Income) => void;
  expenses: Expense[];
  addExpense: (e: Omit<Expense, "id">) => Promise<string | null>;
  updateExpense: (id: string, e: Partial<Expense>) => void;
  removeExpense: (id: string) => void;
  goals: Goal[];
  addGoal: (g: Omit<Goal, "id">) => void;
  contribute: (id: string, amount: number) => void;
  updateGoal: (id: string, patch: Partial<Omit<Goal, "id">>) => void;
  removeGoal: (id: string) => void;
  profile: Profile;
  setProfile: (p: Profile) => void;
  saveProfile: (p: Profile) => Promise<void>;
  totalIncome: number;
  totalExpenses: number;
  remaining: number;
  byCategory: { name: string; amount: number }[];
  history: MonthRecord[];
  timezone: string;
  todayKey: string;
  currentMonthKey: string;
  currentMonthName: string;
  currentMonthLabel: string;
  monthExpenses: Expense[];
  status: { label: string; tone: "good" | "warn" | "bad" };
  peerAverages: PeerAverage[];
  stats: AccountStats;
  splurge: SplurgeState;
  setSplurge: (s: SplurgeSettings) => void;
  shareStats: boolean;
  setShareStats: (v: boolean) => Promise<void>;
  cloud: boolean;
  mode: "guest" | "demo" | "account";
  nextPayday: string;
  nextBill: number;
  categoryTargets: CategoryTargets;
  setCategoryTarget: (month: string, category: string, amount: number) => Promise<boolean>;
  restaurantPlan: number;
  saveRestaurantPlan: (amount: number) => Promise<boolean>;
  saveInitialBudget: (setup: {
    monthlyIncome: number;
    nextPayday: string;
    nextBill: number;
  }) => void;
  startDemo: () => void;
  startGuestBudget: () => void;
  startBlankBudget: () => void;
  guestImportCount: number;
  guestImportBusy: boolean;
  guestImportError: string | null;
  importGuestBudget: () => Promise<boolean>;
  dismissGuestImport: () => void;
  loading: boolean;
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);

function persisted<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readGuestBudget(): GuestBudgetSnapshot {
  return {
    income: persisted("spendly.income", emptyIncome),
    expenses: persisted<Expense[]>("spendly.expenses", []).map(normalizeExpenseSubcategory),
    goals: persisted("spendly.goals", []),
    profile: persisted("spendly.profile", emptyProfile),
    nextPayday: persisted("spendly.next-payday", ""),
    nextBill: persisted("spendly.next-bill", 0),
  };
}

function importDismissedKey(userId: string) {
  return `spendly.guest-import-dismissed.${userId}`;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const iso = isoDate;
const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const monthKeyOf = monthKey;

const isUuid = (v: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

function formatDeadline(date: string | null) {
  if (!date) return "No deadline";
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "No deadline";
  return iso(d);
}

function parseDeadline(text: string): string | null {
  const value = (text ?? "").trim();
  if (!value || /^no deadline$/i.test(value)) return null;
  // "2026-12" (month input) or "2026-12-05"
  const ymd = value.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (ymd) {
    const y = Number(ymd[1]);
    const m = Number(ymd[2]);
    const day = ymd[3] ? Number(ymd[3]) : new Date(y, m, 0).getDate();
    return iso(new Date(y, m - 1, day));
  }
  // "December 2026"
  const named = value.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (named) {
    const idx = MONTHS.findIndex((m) => m.toLowerCase() === named[1].toLowerCase());
    if (idx >= 0) {
      const y = Number(named[2]);
      return iso(new Date(y, idx, new Date(y, idx + 1, 0).getDate()));
    }
  }
  const direct = new Date(value);
  if (!Number.isNaN(direct.getTime())) return iso(direct);
  return null;
}

export function BudgetProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [demoActive, setDemoActive] = useState(false);
  const cloud = !!user && !demoActive;
  const mode: Store["mode"] = cloud ? "account" : demoActive ? "demo" : "guest";
  const localMode = demoActive ? "demo" : "guest";

  const [hydratedMode, setHydratedMode] = useState<Store["mode"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [income, setIncomeState] = useState<Income>(emptyIncome);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [profile, setProfileState] = useState<Profile>(emptyProfile);
  const [peerAverages, setPeerAverages] = useState<PeerAverage[]>([]);
  const [stats, setStats] = useState<AccountStats>(emptyStats);
  const [shareStats, setShareStatsState] = useState(false);
  const [splurgeSettings, setSplurgeSettings] = useState<SplurgeSettings>(defaultSplurge);
  const [history, setHistory] = useState<MonthRecord[]>([]);
  const [nextPayday, setNextPayday] = useState("");
  const [nextBill, setNextBill] = useState(0);
  const [categoryTargets, setCategoryTargets] = useState<CategoryTargets>({});
  const [restaurantPlan, setRestaurantPlan] = useState(0);
  const [guestImportCount, setGuestImportCount] = useState(0);
  const [guestImportBusy, setGuestImportBusy] = useState(false);
  const [guestImportError, setGuestImportError] = useState<string | null>(null);

  useEffect(() => {
    setDemoActive(window.localStorage.getItem("spendly.demo-active") === "true");
  }, []);

  const startDemo = useCallback(() => {
    window.localStorage.setItem("spendly.demo-active", "true");
    setHydratedMode(null);
    setDemoActive(true);
  }, []);

  const startGuestBudget = useCallback(() => {
    window.localStorage.removeItem("spendly.demo-active");
    setHydratedMode(null);
    setDemoActive(false);
  }, []);

  const startBlankBudget = useCallback(() => {
    window.localStorage.removeItem("spendly.demo-active");
    clearGuestBudget(window.localStorage);
    for (const suffix of ["splurge", "category-targets", "restaurant-plan"]) {
      window.localStorage.removeItem(localBudgetKey("guest", suffix));
    }
    setDemoActive(false);
    setIncomeState(emptyIncome);
    setExpenses([]);
    setGoals([]);
    setProfileState(emptyProfile);
    setSplurgeSettings(defaultSplurge);
    setHistory([]);
    setNextPayday("");
    setNextBill(0);
    setCategoryTargets({});
    setRestaurantPlan(0);
    setPeerAverages([]);
    setStats(emptyStats);
    setShareStatsState(false);
    setGuestImportCount(0);
    setGuestImportBusy(false);
    setGuestImportError(null);
    setLoading(false);
    setHydratedMode("guest");
  }, []);

  // The user's real timezone. Detected from the device on mount and kept in
  // sync with it (travelling updates it), persisted with the profile.
  const [timezone, setTimezoneState] = useState<string>(emptyProfile.timezone);

  useEffect(() => {
    const tz = deviceTimeZone();
    if (isValidTimeZone(tz)) setTimezoneState(tz);
  }, []);

  // Real current month in the user's timezone, re-evaluated on a timer so the
  // app rolls over on its own.
  const [currentMonthKey, setCurrentMonthKey] = useState(() =>
    monthKeyOf(zonedNow(emptyProfile.timezone)),
  );

  // Real current day in the user's timezone, so weekly/monthly splurge windows
  // roll over on their own.
  const [todayKey, setTodayKey] = useState(() => iso(zonedNow(emptyProfile.timezone)));

  useEffect(() => {
    const tick = () => {
      const now = zonedNow(timezone);
      const key = monthKeyOf(now);
      setCurrentMonthKey((prev) => (prev === key ? prev : key));
      const day = iso(now);
      setTodayKey((prev) => (prev === day ? prev : day));
    };
    tick();
    const id = setInterval(tick, 60_000);
    const onFocus = () => tick();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [timezone]);

  // Device preferences are scoped too, so demo edits never change a real budget.
  useEffect(() => {
    const key = cloud && user
      ? `spendly.account.${user.id}.splurge`
      : localBudgetKey(localMode, "splurge");
    setSplurgeSettings(persisted(key, !cloud && localMode === "demo" ? demoSplurge : defaultSplurge));
  }, [cloud, localMode, user]);

  // name -> id lookups for cloud mode
  const catIds = useRef<Map<string, string>>(new Map());
  const subIds = useRef<Map<string, string>>(new Map());
  const srcIds = useRef<Map<string, string>>(new Map());
  const incomeRevision = useRef(0);
  const pendingIncome = useRef<Income | null>(null);
  const incomeSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const incomeSaveRunning = useRef(false);
  const reloadAfterIncomeSave = useRef(false);
  const loadGeneration = useRef(0);

  // ---------- separate guest and demo stores (localStorage) ----------
  useEffect(() => {
    if (authLoading || cloud) return;
    loadGeneration.current += 1;
    setLoading(false);
    const demo = localMode === "demo";
    setIncomeState(persisted(localBudgetKey(localMode, "income"), demo ? demoIncome : emptyIncome));
    setExpenses(
      persisted(localBudgetKey(localMode, "expenses"), demo ? makeDemoExpenses() : []).map(
        normalizeExpenseSubcategory,
      ),
    );
    setGoals(persisted(localBudgetKey(localMode, "goals"), demo ? demoGoals : []));
    setProfileState(
      persisted(localBudgetKey(localMode, "profile"), demo ? demoProfile : emptyProfile),
    );
    setNextPayday(persisted(localBudgetKey(localMode, "next-payday"), ""));
    setNextBill(persisted(localBudgetKey(localMode, "next-bill"), 0));
    setCategoryTargets(persisted(localBudgetKey(localMode, "category-targets"), {}));
    setRestaurantPlan(persisted(localBudgetKey(localMode, "restaurant-plan"), demo ? 1400 : 0));
    setHistory(demo ? makeHistory() : []);
    setPeerAverages([]);
    setStats(emptyStats);
    setShareStatsState(false);
    setGuestImportCount(0);
    setGuestImportError(null);
    setHydratedMode(mode);
  }, [authLoading, cloud, currentMonthKey, localMode, mode]);

  useEffect(() => {
    if (authLoading || cloud || hydratedMode !== mode) return;
    localStorage.setItem(localBudgetKey(localMode, "income"), JSON.stringify(income));
    localStorage.setItem(localBudgetKey(localMode, "expenses"), JSON.stringify(expenses));
    localStorage.setItem(localBudgetKey(localMode, "goals"), JSON.stringify(goals));
    localStorage.setItem(localBudgetKey(localMode, "profile"), JSON.stringify(profile));
    localStorage.setItem(localBudgetKey(localMode, "next-payday"), JSON.stringify(nextPayday));
    localStorage.setItem(localBudgetKey(localMode, "next-bill"), JSON.stringify(nextBill));
    localStorage.setItem(localBudgetKey(localMode, "category-targets"), JSON.stringify(categoryTargets));
    localStorage.setItem(localBudgetKey(localMode, "restaurant-plan"), JSON.stringify(restaurantPlan));
  }, [
    authLoading,
    cloud,
    hydratedMode,
    mode,
    localMode,
    income,
    expenses,
    goals,
    profile,
    nextPayday,
    nextBill,
    categoryTargets,
    restaurantPlan,
  ]);

  useEffect(() => {
    if (!cloud || !user) {
      setGuestImportCount(0);
      return;
    }
    if (window.localStorage.getItem(importDismissedKey(user.id)) === "true") {
      setGuestImportCount(0);
      return;
    }
    setGuestImportCount(countGuestEntries(readGuestBudget()));
  }, [cloud, user]);

  // ---------- cloud mode ----------
  const load = useCallback(
    async (force = false) => {
      if (!user || !cloud) return;
      if (!force && (incomeSaveRunning.current || pendingIncome.current)) {
        reloadAfterIncomeSave.current = true;
        return;
      }
      const generation = ++loadGeneration.current;
      setLoading(true);

      const now = zonedNow(timezone);
      const windowStart = iso(new Date(now.getFullYear(), now.getMonth() - 5, 1));
      const mStart = iso(monthStart(now));

      // Carry the previous month's budget forward if this month has no row yet
      // (the scheduled job does this for everyone monthly; this covers users who
      // open the app before/without the job having run for them).
      await supabase.rpc("ensure_current_month_budget", {
        _year: now.getFullYear(),
        _month: now.getMonth() + 1,
      });
      if (generation !== loadGeneration.current) return;

      const [cats, subs, sources, txs, budgets, goalRows, prof, targetRows] = await Promise.all([
        supabase.from("categories").select("id,name"),
        supabase.from("subcategories").select("id,name,category_id"),
        supabase.from("income_sources").select("id,name"),
        supabase
          .from("transactions")
          .select(
            "id,amount,type,category_id,subcategory_id,income_source_id,description,occurred_on,created_at",
          )
          .gte("occurred_on", windowStart)
          .order("occurred_on", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase.from("monthly_budgets").select("*"),
        supabase.from("savings_goals").select("*").order("created_at"),
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("category_monthly_targets").select("month,category,monthly_limit"),
      ]);
      if (generation !== loadGeneration.current) return;

      catIds.current = new Map((cats.data ?? []).map((c) => [c.name, c.id]));
      const catNameById = new Map((cats.data ?? []).map((c) => [c.id, c.name]));
      subIds.current = new Map(
        (subs.data ?? []).map((s) => [`${catNameById.get(s.category_id) ?? ""}::${s.name}`, s.id]),
      );
      const subNameById = new Map((subs.data ?? []).map((s) => [s.id, s.name]));
      srcIds.current = new Map((sources.data ?? []).map((s) => [s.name, s.id]));
      const srcNameById = new Map((sources.data ?? []).map((s) => [s.id, s.name]));

      const rows = txs.data ?? [];

      setExpenses(
        rows
          .filter((t) => t.type === "expense")
          .map((t) =>
            normalizeExpenseSubcategory({
              id: t.id,
              name:
                t.description ||
                (t.subcategory_id ? subNameById.get(t.subcategory_id) : "") ||
                "Expense",
              category: (t.category_id ? catNameById.get(t.category_id) : "") || "Personal",
              amount: Number(t.amount),
              date: t.occurred_on,
            }),
          ),
      );

      const monthBudget = (budgets.data ?? []).find(
        (b) => b.year === now.getFullYear() && b.month === now.getMonth() + 1,
      );
      incomeRevision.current = Number(monthBudget?.revision ?? 0);

      const nextIncome: Income = {
        ...emptyIncome,
        savingsTarget: Number(monthBudget?.savings_target ?? 0),
      };
      const loadedSources = new Set<keyof typeof INCOME_SOURCE_NAMES>();
      for (const t of rows) {
        if (t.type !== "income" || t.occurred_on < mStart) continue;
        const srcName = t.income_source_id ? srcNameById.get(t.income_source_id) : undefined;
        const key = (Object.keys(INCOME_SOURCE_NAMES) as (keyof typeof INCOME_SOURCE_NAMES)[]).find(
          (k) => INCOME_SOURCE_NAMES[k] === srcName,
        );
        // Planner income sources are snapshots, not additive ledger entries. If
        // an older racing client created duplicates, use only the newest row.
        if (key && !loadedSources.has(key)) {
          nextIncome[key] = Number(t.amount);
          loadedSources.add(key);
        }
      }
      setIncomeState(nextIncome);
      setNextPayday(monthBudget?.next_payday ?? "");
      setNextBill(Number(monthBudget?.next_bill ?? 0));
      setRestaurantPlan(Number(monthBudget?.restaurant_plan ?? 0));
      const nextTargets: CategoryTargets = {};
      for (const target of targetRows.data ?? []) {
        const key = target.month.slice(0, 7);
        nextTargets[key] = { ...(nextTargets[key] ?? {}), [target.category]: Number(target.monthly_limit) };
      }
      setCategoryTargets(nextTargets);

      setGoals(
        (goalRows.data ?? []).map((g) => ({
          id: g.id,
          name: g.name,
          target: Number(g.target_amount),
          saved: Number(g.saved_amount),
          deadline: g.deadline ?? "No deadline",
        })),
      );

      // month-over-month history (previous 5 months)
      const hist: MonthRecord[] = [];
      for (let i = 5; i >= 1; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const start = iso(d);
        const end = iso(new Date(d.getFullYear(), d.getMonth() + 1, 1));
        const inMonth = rows.filter((t) => t.occurred_on >= start && t.occurred_on < end);
        const budgetRow = (budgets.data ?? []).find(
          (b) => b.year === d.getFullYear() && b.month === d.getMonth() + 1,
        );
        const monthIncome = inMonth
          .filter((t) => t.type === "income")
          .reduce((s, t) => s + Number(t.amount), 0);
        if (budgetRow || inMonth.length > 0) {
          hist.push({
            month: MONTHS[d.getMonth()],
            budget: Number(budgetRow?.total_budget ?? 0) || monthIncome,
            expenses: inMonth
              .filter((t) => t.type === "expense")
              .reduce((s, t) => s + Number(t.amount), 0),
          });
        }
      }
      setHistory(hist);

      const row = prof.data as Partial<Profile> | null;
      setProfileState({
        ...emptyProfile,
        name: row?.name ?? "",
        email: row?.email || user.email || "",
        college: row?.college ?? "",
        course: row?.course ?? "",
        year: row?.year ?? "",
        phone: row?.phone ?? "",
        lifestyle: row?.lifestyle ?? "",
        accommodation: row?.accommodation ?? "",
        timezone,
      });

      // Keep the stored timezone aligned with the device (e.g. after travelling).
      if ((row as { timezone?: string } | null)?.timezone !== timezone) {
        void supabase.from("profiles").upsert({ id: user.id, timezone }, { onConflict: "id" });
      }
      setShareStatsState(
        Boolean((prof.data as { share_anonymous_stats?: boolean } | null)?.share_anonymous_stats),
      );

      const peers = await supabase.rpc("get_peer_category_averages", {
        _year: now.getFullYear(),
        _month: now.getMonth() + 1,
      });
      if (generation !== loadGeneration.current) return;
      setPeerAverages(
        (peers.data ?? []).map((r) => ({
          category: r.category,
          average: Number(r.avg_amount),
          students: Number(r.student_count),
        })),
      );

      // Real account stats: signup date, budget rows created, months since signup.
      const createdAt =
        (prof.data as { created_at?: string } | null)?.created_at || user.created_at || null;
      if (createdAt) {
        const c = new Date(createdAt);
        const months =
          (now.getFullYear() - c.getFullYear()) * 12 + (now.getMonth() - c.getMonth()) + 1;
        const streak = Math.max(1, months);
        setStats({
          memberSince: createdAt,
          memberSinceLabel: `${MONTHS[c.getMonth()].slice(0, 3)} ${c.getFullYear()}`,
          budgetsCreated: (budgets.data ?? []).length,
          savingsStreak: streak,
          savingsStreakLabel: `${streak} ${streak === 1 ? "month" : "months"}`,
        });
      } else {
        setStats({ ...emptyStats, budgetsCreated: (budgets.data ?? []).length });
      }

      setLoading(false);
      setHydratedMode("account");
    },
    [user, cloud, currentMonthKey, timezone],
  );

  useEffect(() => {
    if (!cloud) return;
    setHydratedMode(null);
    setIncomeState(emptyIncome);
    setExpenses([]);
    setGoals([]);
    setProfileState(emptyProfile);
    setHistory([]);
    setNextPayday("");
    setNextBill(0);
    setCategoryTargets({});
    setRestaurantPlan(0);
    setPeerAverages([]);
    setStats(emptyStats);
    void load();
  }, [cloud, load]);

  useEffect(() => {
    if (!cloud) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [cloud, load]);

  const flushIncomeSave = useCallback(async () => {
    if (!user || !cloud || incomeSaveRunning.current) return;
    const next = pendingIncome.current;
    if (!next) return;

    pendingIncome.current = null;
    incomeSaveRunning.current = true;
    const now = zonedNow(timezone);
    const { data, error } = await supabase.rpc("save_monthly_income", {
      _year: now.getFullYear(),
      _month: now.getMonth() + 1,
      _expected_revision: incomeRevision.current,
      _allowance: next.allowance,
      _scholarship: next.scholarship,
      _parents: next.parents,
      _part_time: next.partTime,
      _savings_target: next.savingsTarget,
      _occurred_on: iso(now),
    });

    if (error) {
      const conflict = error.message.includes("PLANNER_CONFLICT");
      console.error("[planner] income save failed", error);
      pendingIncome.current = null;
      if (incomeSaveTimer.current) clearTimeout(incomeSaveTimer.current);
      incomeSaveTimer.current = null;
      await load(true);
      toast.error(
        conflict
          ? "Newer Planner values were saved on another device. We reloaded them."
          : "Couldn't save your Planner values. Your last saved values were restored.",
      );
    } else {
      const saved = data?.[0];
      incomeRevision.current = Number(saved?.revision ?? incomeRevision.current + 1);
    }

    incomeSaveRunning.current = false;
    if (pendingIncome.current) {
      incomeSaveTimer.current = setTimeout(() => void flushIncomeSave(), 0);
    } else if (reloadAfterIncomeSave.current) {
      reloadAfterIncomeSave.current = false;
      void load(true);
    }
  }, [cloud, load, timezone, user]);

  useEffect(
    () => () => {
      if (incomeSaveTimer.current) clearTimeout(incomeSaveTimer.current);
    },
    [],
  );

  const ensureCategory = useCallback(async (name: string) => {
    const existing = catIds.current.get(name);
    if (existing) return existing;
    const { data } = await supabase
      .from("categories")
      .insert({ name, user_id: (await supabase.auth.getUser()).data.user?.id ?? "" })
      .select("id")
      .single();
    if (data) catIds.current.set(name, data.id);
    return data?.id ?? null;
  }, []);

  const value = useMemo<Store>(() => {
    const totalIncome = income.allowance + income.scholarship + income.parents + income.partTime;
    const monthExpenses = expenses.filter((e) => (e.date ?? "").slice(0, 7) === currentMonthKey);
    const totalExpenses = monthExpenses.reduce((s, e) => s + e.amount, 0);
    const remaining = totalIncome - totalExpenses;
    const byCategory = Array.from(
      new Set([...CATEGORY_NAMES, ...monthExpenses.map((e) => e.category)]),
    )
      .map((name) => ({
        name,
        amount: monthExpenses.filter((e) => e.category === name).reduce((s, e) => s + e.amount, 0),
      }))
      .filter((c) => c.amount > 0 && c.name !== SPLURGE_CATEGORY);

    // ---- Splurge: a deliberate, guilt-free allowance. Spending it fully is
    // the intended outcome, so nothing here produces a warning state.
    const now = new Date(`${todayKey}T00:00:00`);
    const pStart = splurgePeriodStart(splurgeSettings.period, now);
    const pNext = splurgeNextReset(splurgeSettings.period, now);
    const splurgeSpent = expenses
      .filter((e) => e.category === SPLURGE_CATEGORY && (e.date ?? "") >= iso(pStart))
      .reduce((s, e) => s + e.amount, 0);
    const daysUntilReset = Math.max(0, Math.round((pNext.getTime() - now.getTime()) / 86_400_000));
    const splurge: SplurgeState = {
      ...splurgeSettings,
      spent: splurgeSpent,
      left: Math.max(0, splurgeSettings.amount - splurgeSpent),
      used: splurgeSettings.amount > 0 ? Math.min(1, splurgeSpent / splurgeSettings.amount) : 0,
      periodStart: iso(pStart),
      nextReset: iso(pNext),
      daysUntilReset,
      countdownLabel:
        daysUntilReset === 0
          ? "Resets today"
          : daysUntilReset === 1
            ? "Resets tomorrow"
            : `Resets in ${daysUntilReset} days`,
      periodLabel: splurgeSettings.period === "weekly" ? "this week" : "this month",
      resetsLabel:
        splurgeSettings.period === "weekly"
          ? "resets Monday"
          : `resets 1 ${MONTHS[pNext.getMonth()]}`,
      caption: `No guilt spending - resets ${splurgeSettings.period}.`,
    };

    const setSplurge = (s: SplurgeSettings) => {
      setSplurgeSettings(s);
      if (typeof window !== "undefined") {
        const key = cloud && user
          ? `spendly.account.${user.id}.splurge`
          : localBudgetKey(localMode, "splurge");
        localStorage.setItem(key, JSON.stringify(s));
      }
    };

    const ratio = totalIncome > 0 ? totalExpenses / totalIncome : 0;
    const status =
      remaining < 0
        ? ({ label: "Overspending", tone: "bad" } as const)
        : ratio > 0.85
          ? ({ label: "Moderate Spending", tone: "warn" } as const)
          : ({ label: "Healthy Budget", tone: "good" } as const);

    const setIncome = (next: Income) => {
      setIncomeState(next);
      if (!user || !cloud) return;
      pendingIncome.current = next;
      if (incomeSaveTimer.current) clearTimeout(incomeSaveTimer.current);
      incomeSaveTimer.current = setTimeout(() => void flushIncomeSave(), 650);
    };

    const addExpense = async (e: Omit<Expense, "id">) => {
      if (!user || !cloud) {
        const id = crypto.randomUUID();
        setExpenses((p) => [{ ...e, id }, ...p]);
        return id;
      }
      try {
        const categoryId = await ensureCategory(e.category);
        const subId = subIds.current.get(`${e.category}::${e.name}`) ?? null;
        const { data, error } = await supabase
          .from("transactions")
          .insert({
            user_id: user.id,
            amount: e.amount,
            type: "expense",
            category_id: categoryId,
            subcategory_id: subId,
            description: e.name,
            occurred_on: e.date,
            source: e.source ?? null,
          })
          .select("id")
          .single();
        if (error || !data) {
          console.error("[expenses] insert failed", error);
          toast.error("Couldn't add that expense. Try again.");
          return null;
        }
        setExpenses((p) => [{ ...e, id: data.id }, ...p]);
        return data.id;
      } catch (error) {
        console.error("[expenses] insert failed", error);
        toast.error("Couldn't add that expense. Try again.");
        return null;
      }
    };

    const updateExpense = (id: string, patch: Partial<Expense>) => {
      const before = expenses.find((e) => e.id === id);
      setExpenses((p) => p.map((e) => (e.id === id ? { ...e, ...patch } : e)));
      if (!user || !cloud) return;
      void (async () => {
        const nextCategory = patch.category ?? before?.category;
        const nextName = patch.name ?? before?.name;
        const categoryId = patch.category ? await ensureCategory(patch.category) : undefined;
        // Category or subcategory changed: re-resolve the subcategory link so a
        // renamed pairing never keeps the old one attached.
        const touchesTaxonomy = patch.category !== undefined || patch.name !== undefined;
        const subId =
          touchesTaxonomy && nextCategory && nextName
            ? (subIds.current.get(`${nextCategory}::${nextName}`) ?? null)
            : undefined;
        const { error } = await supabase
          .from("transactions")
          .update({
            ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
            ...(patch.name !== undefined ? { description: patch.name } : {}),
            ...(patch.date !== undefined ? { occurred_on: patch.date } : {}),
            ...(categoryId ? { category_id: categoryId } : {}),
            ...(subId !== undefined ? { subcategory_id: subId } : {}),
          })
          .eq("id", id)
          .eq("user_id", user.id);
        if (error) {
          console.error("[expenses] update failed", error);
          toast.error("Couldn't save that change. Try again.");
        }
      })();
    };

    const removeExpense = (id: string) => {
      const target = expenses.find((e) => e.id === id);
      setExpenses((p) => p.filter((e) => e.id !== id));
      if (!user || !cloud || !target) return;
      void (async () => {
        const restore = () => setExpenses((p) => (p.some((e) => e.id === id) ? p : [target, ...p]));
        let deleted: { id: string }[] | null = null;
        let failure: unknown = null;

        if (isUuid(id)) {
          const { data, error } = await supabase
            .from("transactions")
            .delete()
            .eq("id", id)
            .eq("user_id", user.id)
            .select("id");
          deleted = data;
          failure = error;
        }

        // Locally-created ids match no row; fall back to the matching row.
        if (!failure && (!deleted || deleted.length === 0)) {
          const categoryId = catIds.current.get(target.category) ?? null;
          let q = supabase
            .from("transactions")
            .delete()
            .eq("user_id", user.id)
            .eq("type", "expense")
            .eq("amount", target.amount)
            .eq("occurred_on", target.date)
            .eq("description", target.name);
          if (categoryId) q = q.eq("category_id", categoryId);
          const { data, error } = await q.select("id");
          deleted = data;
          failure = error;
        }

        if (failure || !deleted || deleted.length === 0) {
          console.error("[expenses] delete failed", failure);
          restore();
          toast.error("Couldn't remove that expense - it wasn't deleted. Try again.");
        }
      })();
    };

    const addGoal = (g: Omit<Goal, "id">) => {
      const normalized: Omit<Goal, "id"> = {
        ...g,
        deadline: formatDeadline(parseDeadline(g.deadline)),
      };
      if (!user || !cloud) {
        setGoals((p) => [...p, { ...normalized, id: crypto.randomUUID() }]);
        return;
      }
      void (async () => {
        const { data, error } = await supabase
          .from("savings_goals")
          .insert({
            user_id: user.id,
            name: normalized.name,
            target_amount: normalized.target,
            saved_amount: normalized.saved,
            deadline: parseDeadline(g.deadline),
          })
          .select("id")
          .single();
        if (error) console.error("[goals] insert failed", error);
        setGoals((p) => [...p, { ...normalized, id: data?.id ?? crypto.randomUUID() }]);
      })();
    };

    // Writes a goal change to the database for the signed-in user, tied to the
    // goal id. Goals created while signed out have no row yet, so insert one.
    const persistGoal = async (goal: Goal) => {
      if (!user || !cloud) return goal.id;
      const payload = {
        user_id: user.id,
        name: goal.name,
        target_amount: goal.target,
        saved_amount: goal.saved,
        deadline: parseDeadline(goal.deadline),
      };

      if (isUuid(goal.id)) {
        const { data, error } = await supabase
          .from("savings_goals")
          .update(payload)
          .eq("id", goal.id)
          .eq("user_id", user.id)
          .select("id")
          .maybeSingle();
        if (error) {
          console.error("[goals] update failed", error);
          return goal.id;
        }
        if (data?.id) return data.id;
      }

      const { data, error } = await supabase
        .from("savings_goals")
        .insert(payload)
        .select("id")
        .single();
      if (error) {
        console.error("[goals] insert failed", error);
        return goal.id;
      }
      return data.id;
    };

    const applyGoalUpdate = (id: string, patch: Partial<Omit<Goal, "id">>) => {
      const current = goals.find((g) => g.id === id);
      if (!current) return;
      const updated: Goal = {
        ...current,
        ...patch,
        deadline:
          patch.deadline !== undefined
            ? formatDeadline(parseDeadline(patch.deadline))
            : current.deadline,
      };
      setGoals((p) => p.map((g) => (g.id === id ? updated : g)));
      if (!user || !cloud) return;
      void (async () => {
        const newId = await persistGoal(updated);
        if (newId !== id) {
          setGoals((p) => p.map((g) => (g.id === id ? { ...updated, id: newId } : g)));
        }
      })();
    };

    const contribute = (id: string, amount: number) => {
      const current = goals.find((g) => g.id === id);
      if (!current) return;
      applyGoalUpdate(id, { saved: current.saved + amount });
    };

    const updateGoal = (id: string, patch: Partial<Omit<Goal, "id">>) => applyGoalUpdate(id, patch);

    const removeGoal = (id: string) => {
      const removed = goals.find((g) => g.id === id);
      setGoals((p) => p.filter((g) => g.id !== id));
      if (!user || !cloud) return;
      void (async () => {
        let query = supabase.from("savings_goals").delete().eq("user_id", user.id);
        if (isUuid(id)) {
          query = query.eq("id", id);
        } else if (removed) {
          // Goal only ever existed locally — match the database row by content.
          query = query.eq("name", removed.name).eq("target_amount", removed.target);
        } else {
          return;
        }
        const { data, error } = await query.select("id");
        if (error) {
          console.error("[goals] delete failed", error);
          if (removed) setGoals((p) => [...p, removed]);
          toast.error("Couldn't remove the goal - it wasn't deleted. Try again.");
          return;
        }
        if (!data || data.length === 0) {
          console.error("[goals] delete matched no rows", { id });
          if (removed) setGoals((p) => [...p, removed]);
          toast.error("Couldn't remove the goal - it wasn't deleted. Try again.");
        }
      })();
    };

    const setProfile = (p: Profile) => setProfileState(p);

    const saveProfile = async (p: Profile) => {
      setProfileState(p);
      if (typeof window !== "undefined" && !cloud) {
        localStorage.setItem(localBudgetKey(localMode, "profile"), JSON.stringify(p));
      }
      if (!user || !cloud) return;
      const { error } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          name: p.name,
          email: p.email,
          college: p.college,
          course: p.course,
          year: p.year,
          phone: p.phone,
          lifestyle: p.lifestyle,
          accommodation: p.accommodation,
          timezone,
        },
        { onConflict: "id" },
      );
      if (error) throw error;
    };

    const setShareStats = async (v: boolean) => {
      setShareStatsState(v);
      if (!user || !cloud) return;
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, share_anonymous_stats: v }, { onConflict: "id" });
      if (error) {
        setShareStatsState(!v);
        throw error;
      }
      const peers = await supabase.rpc("get_peer_category_averages", {
        _year: zonedNow(timezone).getFullYear(),
        _month: zonedNow(timezone).getMonth() + 1,
      });
      setPeerAverages(
        (peers.data ?? []).map((r) => ({
          category: r.category,
          average: Number(r.avg_amount),
          students: Number(r.student_count),
        })),
      );
    };

    const setCategoryTarget: Store["setCategoryTarget"] = async (month, category, amount) => {
      const previous = categoryTargets;
      const monthTargets = { ...(previous[month] ?? {}) };
      if (amount > 0) monthTargets[category] = amount;
      else delete monthTargets[category];
      const next = { ...previous, [month]: monthTargets };
      setCategoryTargets(next);

      if (!cloud || !user) return true;
      const monthStartKey = `${month}-01`;
      const result = amount > 0
        ? await supabase.from("category_monthly_targets").upsert(
            { user_id: user.id, month: monthStartKey, category, monthly_limit: amount },
            { onConflict: "user_id,month,category" },
          )
        : await supabase
            .from("category_monthly_targets")
            .delete()
            .eq("user_id", user.id)
            .eq("month", monthStartKey)
            .eq("category", category);
      if (result.error) {
        setCategoryTargets(previous);
        toast.error("Couldn't save that category target. Try again.");
        return false;
      }
      return true;
    };

    const saveRestaurantPlan: Store["saveRestaurantPlan"] = async (amount) => {
      const next = Math.max(0, amount);
      const previous = restaurantPlan;
      setRestaurantPlan(next);
      if (!cloud || !user) return true;
      const now = zonedNow(timezone);
      const { error } = await supabase
        .from("monthly_budgets")
        .update({ restaurant_plan: next })
        .eq("user_id", user.id)
        .eq("year", now.getFullYear())
        .eq("month", now.getMonth() + 1);
      if (error) {
        setRestaurantPlan(previous);
        toast.error("Couldn't save the restaurant plan. Try again.");
        return false;
      }
      return true;
    };

    const saveInitialBudget: Store["saveInitialBudget"] = (setup) => {
      const nextIncome = { ...income, allowance: Math.max(0, setup.monthlyIncome) };
      const safeNextBill = Math.max(0, setup.nextBill);
      // Write immediately as well as updating state: Continue can navigate before
      // the first hydration effect finishes, and must never lose the new setup.
      window.localStorage.setItem(localBudgetKey(localMode, "income"), JSON.stringify(nextIncome));
      window.localStorage.setItem(
        localBudgetKey(localMode, "next-payday"),
        JSON.stringify(setup.nextPayday),
      );
      window.localStorage.setItem(
        localBudgetKey(localMode, "next-bill"),
        JSON.stringify(safeNextBill),
      );
      setIncomeState(nextIncome);
      setNextPayday(setup.nextPayday);
      setNextBill(safeNextBill);
      setHydratedMode(mode);
    };

    const importGuestBudget = async () => {
      if (!cloud || !user || guestImportBusy) return false;
      const snapshot = readGuestBudget();
      const count = countGuestEntries(snapshot);
      if (count === 0) {
        setGuestImportCount(0);
        return true;
      }

      setGuestImportBusy(true);
      setGuestImportError(null);
      let importKey = window.localStorage.getItem("spendly.guest-import-key") ?? "";
      if (!isUuid(importKey)) {
        importKey = crypto.randomUUID();
        window.localStorage.setItem("spendly.guest-import-key", importKey);
      }

      const { data, error } = await supabase.rpc("import_guest_budget", {
        _import_key: importKey,
        _income: { ...snapshot.income },
        _expenses: snapshot.expenses.map((expense) => ({
          name: expense.name,
          category: expense.category,
          amount: expense.amount,
          date: expense.date,
          source: expense.source ?? "manual",
        })),
        _goals: snapshot.goals.map((goal) => ({
          name: goal.name,
          target: goal.target,
          saved: goal.saved,
          deadline: parseDeadline(goal.deadline) ?? "",
        })),
        _profile: { ...snapshot.profile },
        _next_payday: snapshot.nextPayday || (null as unknown as string),
        _next_bill: snapshot.nextBill > 0 ? snapshot.nextBill : (null as unknown as number),
        _occurred_on: todayKey,
      });

      if (error) {
        console.error("[guest import] failed", error);
        setGuestImportError("Couldn't import your guest budget. Nothing was cleared; please retry.");
        setGuestImportBusy(false);
        return false;
      }

      clearGuestBudget(window.localStorage);
      window.localStorage.removeItem(importDismissedKey(user.id));
      setGuestImportCount(0);
      setGuestImportBusy(false);
      toast.success(
        data?.[0]?.already_imported
          ? "This guest budget was already imported. The device copy is now cleared."
          : `${count} ${count === 1 ? "entry" : "entries"} imported into your account.`,
      );
      await load(true);
      return true;
    };

    const dismissGuestImport = () => {
      if (user) window.localStorage.setItem(importDismissedKey(user.id), "true");
      setGuestImportCount(0);
      setGuestImportError(null);
    };

    return {
      income,
      setIncome,
      expenses,
      addExpense,
      updateExpense,
      removeExpense,
      goals,
      addGoal,
      contribute,
      updateGoal,
      removeGoal,
      profile,
      setProfile,
      saveProfile,
      totalIncome,
      totalExpenses,
      remaining,
      byCategory,
      history,
      timezone,
      todayKey,
      currentMonthKey,
      currentMonthName: MONTHS[Number(currentMonthKey.slice(5, 7)) - 1],
      currentMonthLabel: `${MONTHS[Number(currentMonthKey.slice(5, 7)) - 1]} ${currentMonthKey.slice(0, 4)}`,
      monthExpenses,
      status,
      peerAverages,
      stats,
      splurge,
      setSplurge,
      shareStats,
      setShareStats,
      cloud,
      mode,
      nextPayday,
      nextBill,
      categoryTargets,
      setCategoryTarget,
      restaurantPlan,
      saveRestaurantPlan,
      saveInitialBudget,
      startDemo,
      startGuestBudget,
      startBlankBudget,
      guestImportCount,
      guestImportBusy,
      guestImportError,
      importGuestBudget,
      dismissGuestImport,
      loading: authLoading || loading || hydratedMode !== mode,
      reset: () => {
        if (user && cloud) {
          void (async () => {
            await supabase.from("transactions").delete().eq("user_id", user.id);
            setExpenses([]);
            setIncomeState(emptyIncome);
            setNextPayday("");
            setNextBill(0);
          })();
          return;
        }
        setIncomeState(demoActive ? demoIncome : emptyIncome);
        setExpenses(demoActive ? makeDemoExpenses() : []);
        setGoals(demoActive ? demoGoals : []);
        setProfileState(demoActive ? demoProfile : emptyProfile);
        setHistory(demoActive ? makeHistory() : []);
        setNextPayday("");
        setNextBill(0);
      },
    };
  }, [
    income,
    expenses,
    goals,
    profile,
    history,
    timezone,
    currentMonthKey,
    todayKey,
    splurgeSettings,
    peerAverages,
    stats,
    shareStats,
    user,
    cloud,
    mode,
    localMode,
    demoActive,
    nextPayday,
    nextBill,
    categoryTargets,
    restaurantPlan,
    guestImportCount,
    guestImportBusy,
    guestImportError,
    authLoading,
    loading,
    hydratedMode,
    ensureCategory,
    flushIncomeSave,
    startDemo,
    startGuestBudget,
    startBlankBudget,
    load,
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBudget() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBudget must be used inside BudgetProvider");
  return ctx;
}

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
