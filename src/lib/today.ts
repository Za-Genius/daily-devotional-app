/**
 * Today's calendar date (YYYY-MM-DD) in the app's timezone for the given
 * instant. Africa/Lagos is UTC+1 with no daylight saving, so the date rolls
 * over at 23:00 UTC.
 *
 * This is the single source of truth for "today" on the server — never use
 * the visitor's clock or a plain UTC date (AGENTS.md, core rule 2).
 */
export function appToday(now: Date, timeZone = "Africa/Lagos"): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
