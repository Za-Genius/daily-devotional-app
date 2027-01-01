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

/**
 * The two-digit month (01–12) of a YYYY-MM-DD string, read straight from
 * the string with slice(5, 7) — never new Date(), so neither the
 * visitor's timezone nor an impossible date like 2027-02-31 (which Date
 * would silently normalize to March) can change the result. Returns null
 * when the string is not a usable date, so callers can render nothing.
 */
export function monthNumber(publishDate: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(publishDate)) return null;
  const month = publishDate.slice(5, 7);
  return /^(0[1-9]|1[0-2])$/.test(month) ? month : null;
}
