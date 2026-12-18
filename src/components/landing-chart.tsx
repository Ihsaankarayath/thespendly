import { AppIcon, CategoryIcon, categoryColor, type AppIconName } from "./app-icons";

const slices = [
  { category: "Accommodation", fraction: 0.3, pull: 9, inner: 60, outer: 84 },
  { category: "Food", fraction: 0.22, pull: 19, inner: 62, outer: 86 },
  { category: "Bills", fraction: 0.17, pull: 7, inner: 58, outer: 80 },
  { category: "Transport", fraction: 0.14, pull: 16, inner: 64, outer: 88 },
  { category: "Education", fraction: 0.17, pull: 12, inner: 60, outer: 82 },
];

function point(radius: number, angle: number) {
  return { x: 110 + Math.cos(angle) * radius, y: 110 + Math.sin(angle) * radius };
}

function ChartChip({ icon, text, color, className }: { icon: AppIconName; text: string; color: string; className: string }) {
  return (
    <div className={`absolute flex items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card py-1.5 pl-1.5 pr-3 font-display text-[11px] font-semibold shadow-lg ${className}`}>
      <span className="grid h-[26px] w-[26px] place-items-center rounded-full bg-secondary" style={{ color }}>
        <AppIcon name={icon} className="h-[15px] w-[15px]" />
      </span>
      {text}
    </div>
  );
}

export function LandingChart() {
  let angle = -1.2;
  return (
    <div className="landing-chart flex flex-1 flex-col items-center justify-center py-3">
      <div className="landing-chart-art relative h-[310px] w-full max-w-[340px]">
        <svg viewBox="0 0 220 220" className="absolute left-1/2 top-1/2 h-[236px] w-[236px] -translate-x-1/2 -translate-y-1/2" aria-label="Example budget chart" role="img">
          {slices.map((slice) => {
            const start = angle + 0.01;
            const end = angle + slice.fraction * Math.PI * 2 - 0.01;
            const middle = (start + end) / 2;
            angle += slice.fraction * Math.PI * 2;
            const dx = Math.cos(middle) * slice.pull;
            const dy = Math.sin(middle) * slice.pull;
            const innerStart = point(slice.inner, start);
            const outerStart = point(slice.outer, start);
            const outerEnd = point(slice.outer, end);
            const innerEnd = point(slice.inner, end);
            const color = categoryColor(slice.category);
            const d = `M ${innerStart.x} ${innerStart.y} L ${outerStart.x} ${outerStart.y} A ${slice.outer} ${slice.outer} 0 0 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A ${slice.inner} ${slice.inner} 0 0 0 ${innerStart.x} ${innerStart.y} Z`;
            const icon = point((slice.inner + slice.outer) / 2, middle);
            return (
              <g key={slice.category} transform={`translate(${dx} ${dy})`}>
                <path d={d} fill={color} stroke={color} strokeWidth="4" strokeLinejoin="round" />
                <CategoryIcon category={slice.category} x={icon.x - 8.5} y={icon.y - 8.5} width={17} height={17} className="" />
              </g>
            );
          })}
          <text x="110" y="108" textAnchor="middle" fill="var(--foreground)" fontSize="26" fontWeight="700">₹1,250</text>
          <text x="110" y="126" textAnchor="middle" fill="var(--muted-foreground)" fontSize="8.5" letterSpacing="1.4">LEFT TILL PAYDAY</text>
        </svg>
        <ChartChip icon="home" text="Rent · ₹9,000" color={categoryColor("Accommodation")} className="left-0 top-1" />
        <ChartChip icon="calendar" text="Payday in 12 days" color="var(--primary)" className="right-1.5 top-[18px]" />
        <ChartChip icon="train" text="Metro · ₹80" color={categoryColor("Transport")} className="bottom-[18px] left-3" />
        <ChartChip icon="target" text="Goal ₹2,400" color={categoryColor("Personal")} className="bottom-1 right-0" />
      </div>
      <p aria-hidden="true" className="text-center font-mono text-[11px] text-muted-foreground">&nbsp;</p>
    </div>
  );
}
