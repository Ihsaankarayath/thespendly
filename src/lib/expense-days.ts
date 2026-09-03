/**
 * Shared day-grouping helper for expense lists.
 *
 * Used by the Expenses page list, the History page daily overview,
 * the CSV export and the server-side monthly report PDF.
 */
export type DayItem = { id?: string; name: string; category: string; amount: number };

export type ExpenseDay<T extends DayItem = DayItem> = {
  key: string;
  label: string;
  total: number;
  items: T[];
};

const shiftDay = (key: string, delta: number) => {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y!, m! - 1, d! + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
    dt.getDate(),
  ).padStart(2, "0")}`;
};

export function formatDayLabel(key: string, todayKey?: string) {
  const [y, m, d] = key.split("-").map(Number);
  const label = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(y!, m! - 1, d!));
  if (!todayKey) return label;
  if (key === todayKey) return `Today · ${label}`;
  if (key === shiftDay(todayKey, -1)) return `Yesterday · ${label}`;
  return label;
}

export function groupByDay<T extends DayItem & { date: string }>(
  items: T[],
  todayKey?: string,
): ExpenseDay<T>[] {
  const map = new Map<string, { total: number; items: T[] }>();
  for (const e of items) {
    const entry = map.get(e.date) ?? { total: 0, items: [] as T[] };
    entry.total += e.amount;
    entry.items.push(e);
    map.set(e.date, entry);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, v]) => ({ key, label: formatDayLabel(key, todayKey), total: v.total, items: v.items }));
}
