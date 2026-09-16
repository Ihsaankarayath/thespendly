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

function pastDateBounds(timezone: string) {
  const now = zonedNow(timezone);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return {
    monthStart: new Date(now.getFullYear(), now.getMonth(), 1),
    yesterday: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
  };
}

export function PastExpenseDatePicker({
  value,
  onChange,
  timezone,
}: {
  value: string;
  onChange: (value: string) => void;
  timezone: string;
}) {
  const [open, setOpen] = useState(false);
  const [bounds, setBounds] = useState(() => pastDateBounds(timezone));
  const selected = dateFromValue(value);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) setBounds(pastDateBounds(timezone));
    setOpen(nextOpen);
  };

  return (
    <div>
      <p className="label-mono text-muted-foreground">Missing date</p>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn(
              "mt-3 h-auto w-full justify-start border-border bg-secondary px-4 py-3 text-left font-display text-lg text-foreground shadow-none hover:bg-secondary hover:text-primary",
              !selected && "text-muted-foreground",
            )}
          >
            <CalendarIcon className="text-primary" />
            {selected ? format(selected, "d MMMM yyyy") : "Choose a past date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="z-[100] w-auto border-border bg-popover p-0 shadow-xl"
          align="start"
        >
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected ?? bounds.yesterday}
            startMonth={bounds.monthStart}
            endMonth={bounds.yesterday}
            disabled={[{ before: bounds.monthStart }, { after: bounds.yesterday }]}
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
    </div>
  );
}