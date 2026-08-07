/**
 * Timezone-aware date helpers.
 *
 * Every "today" / "this month" decision in the app goes through here so dates
 * follow the user's real local calendar rather than UTC or the server clock.
 * A transaction logged at 11 PM IST stays on that IST day.
 */

export const FALLBACK_TZ = "UTC";

/** The device's IANA timezone, e.g. "Asia/Kolkata". */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || FALLBACK_TZ;
  } catch {
    return FALLBACK_TZ;
  }
}

export function isValidTimeZone(tz: string | null | undefined): boolean {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * A Date whose *local* fields (getFullYear/getMonth/getDate/getHours) read as
 * the wall-clock time in `tz`. Use it anywhere the old code called `new Date()`
 * to mean "now, for this user".
 */
export function zonedNow(tz: string, at: Date = new Date()): Date {
  if (!isValidTimeZone(tz)) return new Date(at.getTime());
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? "0");
  const hour = get("hour") % 24;
  return new Date(get("year"), get("month") - 1, get("day"), hour, get("minute"), get("second"));
}

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD for a Date's local fields. */
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** YYYY-MM for a Date's local fields. */
export const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** Today's calendar date in `tz`. */
export const todayIn = (tz: string) => isoDate(zonedNow(tz));

/** Current calendar month in `tz`. */
export const monthKeyIn = (tz: string) => monthKey(zonedNow(tz));
