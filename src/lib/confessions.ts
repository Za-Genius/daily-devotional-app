/**
 * The seven Confess declarations — one per weekday — plus the single date
 * that shows all of them.
 *
 * This file is the ONLY place the texts live. The public view picks an
 * entry from the devotional's own publish_date (never the visitor's
 * clock), so a given devotional shows the same declaration forever, in
 * every timezone.
 */

/**
 * Index = weekday of publish_date, 0 = Sunday … 6 = Saturday — the same
 * numbering getUTCDay() returns. Each entry is "<n>. <title>" — the title
 * line only, exactly as the printed devotional shows it (no body text).
 */
export const CONFESSIONS = [
  "1. We have faith in God.",
  "2. The Word builds our faith.",
  "3. We speak by faith.",
  "4. We walk by faith, not by sight.",
  "5. Our faith works.",
  "6. Our faith overcomes.",
  "7. We will finish in faith.",
] as const;

/** On this publish_date only, the section shows all seven declarations. */
export const ALL_CONFESSIONS_DATE = "2027-12-26";

/**
 * The weekday (0 = Sunday … 6 = Saturday) of a YYYY-MM-DD string, computed
 * from the date itself in UTC — no clock, no visitor timezone. Returns
 * null for anything that is not a real calendar date (2027-02-31 matches
 * the shape but Date would silently normalize it to March).
 */
function weekdayIndex(publishDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(publishDate)) return null;
  const date = new Date(`${publishDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== publishDate) return null;
  return date.getUTCDay();
}

/**
 * The declarations to render for a devotional's date: exactly one for its
 * weekday, all seven in order on 2027-12-26, or none when the date is
 * unusable (an invalid preview draft).
 */
export function confessionsFor(publishDate: string): string[] {
  if (publishDate === ALL_CONFESSIONS_DATE) return [...CONFESSIONS];
  const weekday = weekdayIndex(publishDate);
  return weekday === null ? [] : [CONFESSIONS[weekday]];
}
