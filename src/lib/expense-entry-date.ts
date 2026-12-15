import { format, isValid, parseISO, subDays } from "date-fns";
import { isoDate } from "./timezone";

export function expenseEntryDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = parseISO(value);
  return isValid(date) && isoDate(date) === value ? date : null;
}

export function isAllowedExpenseDate(value: string, today: string): boolean {
  return Boolean(expenseEntryDate(value) && expenseEntryDate(today) && value <= today);
}

export function expenseDateLabel(value: string, today: string): string {
  if (value === today) return "Today";
  const current = expenseEntryDate(today);
  if (current && value === isoDate(subDays(current, 1))) return "Yesterday";
  const date = expenseEntryDate(value);
  return date ? format(date, date.getFullYear() === current?.getFullYear() ? "EEE d MMM" : "EEE d MMM yyyy") : "Today";
}