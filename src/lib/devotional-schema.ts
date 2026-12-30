import { z } from "zod";

/**
 * Shape of a devotional as entered in the admin forms. Used by the server
 * for request validation and by the forms for the same checks before
 * submitting, so both sides always agree.
 */
export const devotionalSchema = z.object({
  publish_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must look like 2026-12-30"),
  title: z.string().trim().min(1, "Title is required"),
  scripture_reference: z
    .string()
    .trim()
    .min(1, "Scripture reference is required"),
  scripture_text: z.string().trim().optional(),
  body: z.string().trim().min(1, "Body is required"),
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
