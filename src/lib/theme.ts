import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light" | "auto";
export type ResolvedTheme = "dark" | "light";

const KEY = "spendly-theme";
const EVENT = "spendly-theme-change";

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "auto";
  const value = localStorage.getItem(KEY);
  return value === "light" || value === "dark" || value === "auto" ? value : "auto";
}

export function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const resolved = theme === "auto" ? systemTheme() : theme;
  document.documentElement.classList.toggle("light-mode", resolved === "light");
  document.documentElement.dataset["theme"] = theme;
  document.documentElement.style.colorScheme = resolved;
}

export function setStoredTheme(theme: Theme) {
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, theme);
    window.dispatchEvent(new Event(EVENT));
  }
  applyTheme(theme);
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(prefers-color-scheme: light)");
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) callback();
  };
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", onStorage);
  media.addEventListener("change", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", callback);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getStoredTheme, () => "auto" as const);
}

export function useResolvedTheme(): ResolvedTheme {
  return useSyncExternalStore(
    subscribe,
    () => {
      const theme = getStoredTheme();
      return theme === "auto" ? systemTheme() : theme;
    },
    () => "dark" as const,
  );
}
