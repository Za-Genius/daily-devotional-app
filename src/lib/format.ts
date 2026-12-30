/**
 * Format a YYYY-MM-DD date string without Date parsing, so the calendar
 * date can never shift across timezones.
 */
export function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const monthName = new Intl.DateTimeFormat("en-US", { month: "long" })
    .format(new Date(year, month - 1, day));
  return `${monthName} ${day}, ${year}`;
}

/** "December 2026" — used to group the archive by month. */
export function formatMonth(date: string): string {
  const [year, month] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

/** "Wed, Dec 30" — compact label for list rows and nav links. */
export function formatShortDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(year, month - 1, day));
}

/**
 * The calendar day after a YYYY-MM-DD date, computed in UTC so the date
 * can never skip or repeat across timezones (used for the bulk form's
 * "add another" chain).
 */
export function nextDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
