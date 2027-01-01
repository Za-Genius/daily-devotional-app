import { z } from "zod";

/**
 * Shape of a devotional as entered in the admin forms. Used by the server
 * for request validation and by the forms for the same checks before
 * submitting, so both sides always agree.
 */
/**
 * True only for a date that exists on the calendar. The regex alone lets
 * 2026-02-31 through, which the browser then renders as "March 3, 2026"
 * (Date normalization) and which can never match appToday() — so such a row
 * would be publicly unreachable while showing "Scheduled" forever.
 *
 * setUTCFullYear (unlike Date.UTC) does not map years 0-99 into 1900-1999,
 * and it normalizes overflows, so the roundtrip check catches month 13,
 * day 32, April 31 and Feb 29 on non-leap years alike.
 */
function isRealCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match === null) return false;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const devotionalSchema = z.object({
  publish_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must look like 2026-12-30")
    .refine(isRealCalendarDate, "Date must be a real calendar date"),
  title: z.string().trim().min(1, "Title is required"),
  scripture_reference: z
    .string()
    .trim()
    .min(1, "Scripture reference is required"),
  scripture_text: z.string().trim().optional(),
  body: z.string().trim().min(1, "Body is required"),
  // `error` also covers the key being absent entirely, so a hand-written
  // request without reflection gets the same message as a blank field.
  reflection: z
    .string({ error: "Reflection is required" })
    .trim()
    .min(1, "Reflection is required"),
  prayer: z.string().trim().optional(),
});

export type DevotionalInput = z.infer<typeof devotionalSchema>;

/** Field-level messages from a failed safeParse, keyed by field name. */
export function fieldErrorsFrom(
  error: z.ZodError,
): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    if (fields[field] === undefined) {
      fields[field] = issue.message;
    }
  }
  return fields;
}
