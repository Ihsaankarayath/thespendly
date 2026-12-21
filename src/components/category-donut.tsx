import { useMemo } from "react";
import { CategoryIcon, categoryColor } from "./app-icons";
import { formatMoney, moneyPercent } from "@/lib/money";

type DonutItem = { category: string; amount: number };

const money = formatMoney;

export function CategoryDonut({ items }: { items: DonutItem[] }) {
  const groups = useMemo(() => {
    const totals = new Map<string, number>();
    for (const item of items) totals.set(item.category, (totals.get(item.category) ?? 0) + item.amount);
    return [...totals.entries()]
      .map(([category, amount]) => ({ category, amount }))
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [items]);
  const total = groups.reduce((sum, item) => sum + item.amount, 0);
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <svg viewBox="0 0 340 300" className="mx-auto block h-auto w-full max-w-[340px]" role="img" aria-label={total ? `Expenses by category. Total ${money(total)}` : "No expenses yet"}>
      {total === 0 ? (
        <>
          <circle cx="170" cy="150" r={radius} fill="none" stroke="var(--border)" strokeWidth="28" />
          <text x="170" y="146" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">No expenses</text>
          <text x="170" y="166" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">yet</text>
        </>
      ) : (
        <>
          {groups.map((group) => {
            const fraction = group.amount / total;
            const segmentOffset = offset;
            offset += fraction;
            const angle = (segmentOffset + fraction / 2) * Math.PI * 2 - Math.PI / 2;
            const iconX = 170 + Math.cos(angle) * radius;
            const iconY = 150 + Math.sin(angle) * radius;
            const percentX = 170 + Math.cos(angle) * 108;
            const percentY = 150 + Math.sin(angle) * 108;
            const color = categoryColor(group.category);
            return (
              <g key={group.category}>
                <circle cx="170" cy="150" r={radius} fill="none" stroke={color} strokeWidth="28" strokeDasharray={`${fraction * circumference} ${circumference}`} strokeDashoffset={-segmentOffset * circumference} transform="rotate(-90 170 150)" />
                {fraction >= 0.075 && (
                  <>
                    <circle cx={iconX} cy={iconY} r="13" fill="var(--card)" fillOpacity=".9" />
                    <CategoryIcon category={group.category} x={iconX - 10} y={iconY - 10} width={20} height={20} className="" />
                  </>
                )}
                <text x={percentX} y={percentY + 4} textAnchor="middle" fill={color} fontSize="10" fontWeight="700">{moneyPercent(group.amount, total)}%</text>
              </g>
            );
          })}
          <text x="170" y="146" textAnchor="middle" fill="var(--muted-foreground)" fontSize="10" letterSpacing="1.2">SPENT</text>
          <text x="170" y="170" textAnchor="middle" fill="var(--foreground)" fontSize="18" fontWeight="700">{money(total)}</text>
        </>
      )}
    </svg>
  );
}
