import type { CSSProperties, ReactNode } from "react";

export type AppIconName =
  | "home"
  | "dining"
  | "train"
  | "receipt"
  | "book"
  | "user"
  | "game"
  | "alert"
  | "dumbbell"
  | "ball"
  | "gift"
  | "chart"
  | "file"
  | "more"
  | "target"
  | "calendar"
  | "spark"
  | "gear"
  | "flask"
  | "wallet"
  | "mic"
  | "kb"
  | "sun"
  | "moon";

const CATEGORY_ICONS: Record<string, AppIconName> = {
  Accommodation: "home",
  Food: "dining",
  Transport: "train",
  Bills: "receipt",
  Education: "book",
  Personal: "user",
  Entertainment: "game",
  Emergency: "alert",
  Fitness: "dumbbell",
  Sports: "ball",
  Splurge: "gift",
};

export const CATEGORY_COLOR_VARS: Record<string, string> = {
  Accommodation: "var(--category-accommodation)",
  Food: "var(--category-food)",
  Transport: "var(--category-transport)",
  Bills: "var(--category-bills)",
  Education: "var(--category-education)",
  Personal: "var(--category-personal)",
  Entertainment: "var(--category-entertainment)",
  Emergency: "var(--category-emergency)",
  Fitness: "var(--category-fitness)",
  Sports: "var(--category-sports)",
  Splurge: "var(--category-splurge)",
};

export function categoryColor(category: string) {
  return CATEGORY_COLOR_VARS[category] ?? "var(--primary)";
}

function geometry(name: AppIconName): ReactNode {
  switch (name) {
    case "home":
      return <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5v-5h4v5" /></>;
    case "dining":
      return <><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10" /><path d="M17 21V3c-2.5 1.5-3.5 4-3.5 7.5 0 1.5 1 2.5 3.5 2.5" /></>;
    case "train":
      return <><rect x="5" y="3" width="14" height="14" rx="4" /><path d="M5 11h14M9 21l2-4M15 21l-2-4" /><circle cx="9" cy="14" r=".6" /><circle cx="15" cy="14" r=".6" /></>;
    case "receipt":
      return <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>;
    case "book":
      return <><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" /><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" /></>;
    case "user":
      return <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></>;
    case "game":
      return <><rect x="3" y="7" width="18" height="11" rx="5" /><path d="M8 10.5v4M6 12.5h4" /><circle cx="15.5" cy="11.5" r=".6" /><circle cx="17.5" cy="13.5" r=".6" /></>;
    case "alert":
      return <><path d="M12 4 2.8 19.5h18.4z" /><path d="M12 10v4.5M12 17.2v.1" /></>;
    case "dumbbell":
      return <><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" /></>;
    case "ball":
      return <><circle cx="12" cy="12" r="9" /><path d="M3.5 9.5C8 9 11 11 12 12s4 3 8.5 2.5M9 3.6c1 3 .5 6-2 8.5M15 20.4c-1-3-.5-6 2-8.5" /></>;
    case "gift":
      return <><rect x="3.5" y="8" width="17" height="4" rx="1" /><path d="M5 12v8h14v-8M12 8v12M12 8c-1-3-4.5-3.5-4.5-1.5S10 8 12 8zM12 8c1-3 4.5-3.5 4.5-1.5S14 8 12 8z" /></>;
    case "file":
      return <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>;
    case "more":
      return <><circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" /></>;
    case "target":
      return <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" /></>;
    case "calendar":
      return <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>;
    case "spark":
      return <><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 17v4M17 19h4" /></>;
    case "gear":
      return <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>;
    case "flask":
      return <><path d="M9 3h6M10 3v6l-5.5 9.5A1.5 1.5 0 0 0 5.8 21h12.4a1.5 1.5 0 0 0 1.3-2.5L14 9V3" /><path d="M7.5 15h9" /></>;
    case "wallet":
      return <><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" /><rect x="3" y="8" width="18" height="12" rx="3" /><circle cx="16.5" cy="14" r="1.1" /></>;
    case "mic":
      return <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>;
    case "kb":
      return <><rect x="2.5" y="6" width="19" height="12" rx="3" /><path d="M6.5 10h.1M10 10h.1M13.5 10h.1M17 10h.1M7.5 14h9" /></>;
    case "sun":
      return <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>;
    case "moon":
      return <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />;
    case "chart":
      return null;
  }
}

export function AppIcon({
  name,
  className = "",
  style,
  x,
  y,
  width,
  height,
}: {
  name: AppIconName;
  className?: string;
  style?: CSSProperties;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  if (name === "chart") {
    return (
      <svg viewBox="0 0 1024 1024" fill="currentColor" className={className} style={style} x={x} y={y} width={width} height={height} aria-hidden="true">
        <path d="M370.944 394.459429H182.857143v352.658285h188.086857v-352.658285z m-47.030857 305.627428H229.888V441.417143h94.025143v258.633143zM606.025143 182.857143H418.011429v564.260571h188.050285V182.857143z m-46.994286 517.229714h-94.061714V229.888h94.061714v470.198857zM182.857143 794.112h658.285714V841.142857H182.857143v-47.030857z m470.198857-46.994286H841.142857V300.397714h-188.086857V747.154286zM700.086857 347.428571h94.025143v352.658286h-94.025143V347.428571z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} style={style} x={x} y={y} width={width} height={height} aria-hidden="true">
      {geometry(name)}
    </svg>
  );
}

export function CategoryIcon({ category, className = "h-5 w-5", x, y, width, height }: { category: string; className?: string; x?: number; y?: number; width?: number; height?: number }) {
  return <AppIcon name={CATEGORY_ICONS[category] ?? "receipt"} className={className} style={{ color: categoryColor(category) }} x={x} y={y} width={width} height={height} />;
}
