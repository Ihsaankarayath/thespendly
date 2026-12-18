import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isoDate, zonedNow } from "@/lib/timezone";
import { cn } from "@/lib/utils";

function dateFromValue(value: string): Date | undefined {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function startOfToday(timezone: string) {
  const now = zonedNow(timezone);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function GoalDatePicker({
  value,
  onChange,
  timezone,
  label,
  compact = false,
}: {
  value: string;
  onChange: (value: string) => void;
  timezone: string;
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState(() => startOfToday(timezone));
  const selected = dateFromValue(value);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) setToday(startOfToday(timezone));
    setOpen(nextOpen);
  };

  const picker = (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "w-full justify-start border-border bg-secondary text-left font-display text-foreground shadow-none hover:bg-secondary hover:text-primary",
            compact ? "h-10 px-3 text-sm" : "mt-3 h-auto px-4 py-3 text-lg",
            !selected && "text-muted-foreground",
          )}
        >
          <CalendarIcon className="text-primary" />
          {selected ? format(selected, "d MMMM yyyy") : "Choose a date"}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="goal-calendar-popover z-[100] w-auto border-border bg-popover p-0 shadow-xl"
        align="start"
      >
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? today}
          disabled={{ before: today }}
          startMonth={new Date(today.getFullYear(), today.getMonth(), 1)}
          onSelect={(date) => {
            if (!date) return;
            onChange(isoDate(date));
            setOpen(false);
          }}
          className="pointer-events-auto bg-popover font-mono"
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );

  if (!label) return picker;

  return (
    <div>
      <p className="label-mono text-muted-foreground">{label}</p>
      {picker}
    </div>
  );
}