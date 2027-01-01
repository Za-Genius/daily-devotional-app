import type { DevotionalInput } from "./devotional-schema";

/**
 * localStorage-backed draft for the bulk entry form (AGENTS.md: "Auto-save
 * the unsent form to localStorage, so pasted text survives a refresh or an
 * expired session. Clear it only after a successful save.").
 *
 * The storage is injected so the draft lifecycle is testable without a
 * browser; the page passes window.localStorage.
 */
export type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const DRAFT_KEY = "admin.bulk-entry.draft.v1";
export const MAX_BULK_ENTRIES = 31;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

/**
 * Coerce one stored entry to a well-formed DevotionalInput, field by
 * field. Drafts are written while the user is mid-typing, so entries are
 * often invalid — they must still survive a refresh, which is why this
 * never runs the Zod schema (that would discard partial work). Drafts
 * saved before the reflection column existed simply lack that key and
 * restore with reflection: "" (they load; only saving needs it filled in).
 */
function sanitizeEntry(raw: unknown): DevotionalInput {
  const record = asRecord(raw) ?? {};
  const text = (field: string): string =>
    typeof record[field] === "string" ? (record[field] as string) : "";
  return {
    publish_date: text("publish_date"),
    title: text("title"),
    scripture_reference: text("scripture_reference"),
    scripture_text: text("scripture_text"),
    body: text("body"),
    reflection: text("reflection"),
    prayer: text("prayer"),
  };
}

function hasContent(entries: DevotionalInput[]): boolean {
  return entries.some((entry) =>
    Object.values(entry).some(
      (value) => typeof value === "string" && value !== "",
    ),
  );
}

/** The saved draft, or null when there is nothing worth restoring. */
export function loadDraft(storage: DraftStorage): DevotionalInput[] | null {
  try {
    const raw = storage.getItem(DRAFT_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    const entries = parsed
      .slice(0, MAX_BULK_ENTRIES)
      .map((item) => sanitizeEntry(item));
    // An all-empty draft is indistinguishable from a fresh form — restore
    // nothing so the form can seed itself with the server's date.
    return hasContent(entries) ? entries : null;
  } catch {
    // Corrupted or unreadable storage: start fresh instead of crashing.
    return null;
  }
}

/** Persist the unsent form. Best-effort: quota errors must not break typing. */
export function saveDraft(
  storage: DraftStorage,
  entries: DevotionalInput[],
): void {
  try {
    storage.setItem(DRAFT_KEY, JSON.stringify(entries));
  } catch {
    // Storage full or unavailable — the draft is a convenience, not data.
  }
}

/** Remove the draft. Called only after a successful save (AGENTS.md). */
export function clearDraft(storage: DraftStorage): void {
  try {
    storage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to do — an orphaned draft is harmless.
  }
}
