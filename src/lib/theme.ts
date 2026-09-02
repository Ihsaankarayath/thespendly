export type Theme = "dark" | "light";

const KEY = "spendly-theme";

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  return localStorage.getItem(KEY) === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("light-mode", theme === "light");
}

export function setStoredTheme(theme: Theme) {
  if (typeof window !== "undefined") localStorage.setItem(KEY, theme);
  applyTheme(theme);
}
