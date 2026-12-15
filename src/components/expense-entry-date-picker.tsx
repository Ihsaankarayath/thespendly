import { useState } from "react";
import { CalendarIcon, ChevronDown } from "lucide-react";
import { subDays } from "date-fns";
import { Calendar } from "./ui/calendar";
import { expenseEntryDate, expenseDateLabel, isAllowedExpenseDate } from "@/lib/expense-entry-date";
import { isoDate, todayIn } from "@/lib/timezone";

export function ExpenseEntryDatePicker({ value, today, timezone, open, onOpenChange, onChange, disabled }: {
  value: string;
  today: string;
  timezone: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const [calendarToday, setCalendarToday] = useState(today);
  const current = expenseEntryDate(calendarToday);
  const selected = expenseEntryDate(value);
  const select = (date: Date) => {
    const key = isoDate(date);
    if (!isAllowedExpenseDate(key, todayIn(timezone))) return;
    onChange(key);
    onOpenChange(false);
  };

  if (!open) return (
    <div className="mb-5 flex justify-center">
      <button type="button" aria-label={`Pick a date: ${expenseDateLabel(value, today)}`} disabled={disabled}
        onClick={() => { setCalendarToday(todayIn(timezone)); onOpenChange(true); }}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 font-display text-xs font-medium text-muted-foreground disabled:opacity-50">
        <CalendarIcon className="h-3.5 w-3.5" />{expenseDateLabel(value, today)}<ChevronDown className="h-3 w-3" />
      </button>
    </div>
  );

  return (
    <div className="pointer-events-auto py-2">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Pick a date</h2>
        <button type="button" onClick={() => onOpenChange(false)} className="px-0.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Back</button>
      </div>
      {current && <>
        <div className="mb-4 flex gap-2">
          <button type="button" onClick={() => select(current)} className="rounded-full border border-border px-4 py-2 font-display text-sm font-medium">Today</button>
          <button type="button" onClick={() => select(subDays(current, 1))} className="rounded-full border border-border px-4 py-2 font-display text-sm font-medium">Yesterday</button>
        </div>
        <Calendar mode="single" selected={selected ?? undefined} defaultMonth={selected ?? current}
          today={current} endMonth={current} disabled={{ after: current }}
          onSelect={(date) => { if (date) select(date); }} initialFocus
          className="pointer-events-auto mx-auto bg-card font-mono [--cell-size:2.25rem]"
          classNames={{ today: "rounded-md [&_button]:ring-1 [&_button]:ring-primary", disabled: "text-muted-foreground opacity-30" }}
        />
      </>}
    </div>
  );
}