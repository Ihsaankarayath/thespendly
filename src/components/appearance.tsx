import { AppIcon } from "./app-icons";
import { setStoredTheme, useResolvedTheme, useTheme, type Theme } from "@/lib/theme";

export function ThemeButton() {
  const theme = useTheme();
  const resolved = useResolvedTheme();
  return (
    <button
      type="button"
      aria-label="Switch light or dark mode"
      title={`Appearance: ${theme}`}
      onClick={() => setStoredTheme(resolved === "dark" ? "light" : "dark")}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
    >
      <AppIcon name={resolved === "dark" ? "sun" : "moon"} className="h-[18px] w-[18px]" />
    </button>
  );
}

export function AppearanceControl() {
  const theme = useTheme();
  const options: { value: Theme; label: string }[] = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "auto", label: "Auto" },
  ];
  return (
    <div className="flex rounded-full bg-card p-1" aria-label="Appearance">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={theme === option.value}
          onClick={() => setStoredTheme(option.value)}
          className={`flex-1 rounded-full px-3 py-2.5 font-display text-sm font-semibold transition-colors ${theme === option.value ? "bg-secondary text-foreground" : "text-muted-foreground"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
