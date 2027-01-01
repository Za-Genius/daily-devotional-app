import type { DevotionalInput } from "./devotional-schema";

/**
 * One-shot handoff between an admin form and the preview page
 * (/admin/preview). The form snapshots what is currently typed, the preview
 * renders it, and "Back to edit" returns to the form that owns it.
 *
 * sessionStorage (not the bulk form's localStorage draft): the snapshot is
 * transient per tab — it survives a refresh of the preview page, dies with
 * the tab, and is consumed by its owning form on the next mount so stale
 * text can never resurface in a different form. Storage is injected so the
 * lifecycle is testable without a browser.
 */
export type PreviewStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const PREVIEW_KEY = "admin.preview.v1";

export type PreviewHandoff = {
  values: DevotionalInput;
  /** The form route that owns this snapshot, e.g. "/admin/edit/7". */
  returnTo: string;
};

/**
 * The only routes a handoff may return to. Everything else (external
 * URLs, "//evil.example", "/admin/../..") is rejected — returnTo comes
 * from storage, so it is treated as untrusted input.
 */
function safeReturnTo(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  if (raw === "/admin/new" || raw === "/admin/bulk") return raw;
  if (/^\/admin\/edit\/\d+$/.test(raw)) return raw;
  return null;
}

/**
 * Coerce one stored snapshot to a well-formed DevotionalInput, field by
 * field. Snapshots are taken mid-typing, so they are often invalid — they
 * must still render on the preview page, which is why this never runs the
 * Zod schema (that would discard partial work).
 */
function sanitizeValues(raw: unknown): DevotionalInput {
  const record =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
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

/** Persist the snapshot the preview page will render. Best-effort. */
export function savePreview(
  storage: PreviewStorage,
  handoff: PreviewHandoff,
): void {
  try {
    storage.setItem(PREVIEW_KEY, JSON.stringify(handoff));
  } catch {
    // Storage unavailable — preview degrades to "nothing to preview".
  }
}

/** The stored snapshot, or null when missing, malformed or not ours. */
export function loadPreview(storage: PreviewStorage): PreviewHandoff | null {
  try {
    const raw = storage.getItem(PREVIEW_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;

    const returnTo = safeReturnTo(record.returnTo);
    if (returnTo === null) return null;

    return { values: sanitizeValues(record.values), returnTo };
  } catch {
    // Corrupted or unreadable storage: treat as no snapshot.
    return null;
  }
}

/**
 * The snapshot owned by `route`, if any. Pure on purpose: React
 * StrictMode double-invokes state initializers, so reading must never
 * mutate — clearing happens only after a successful save (the same rule
 * the bulk form's localStorage draft follows).
 */
export function previewValuesFor(
  storage: PreviewStorage,
  route: string,
): DevotionalInput | null {
  const handoff = loadPreview(storage);
  if (handoff === null) return null;
  return handoff.returnTo === route ? handoff.values : null;
}

/** Remove the snapshot. Called only after a successful save. */
export function clearPreview(storage: PreviewStorage): void {
  try {
    storage.removeItem(PREVIEW_KEY);
  } catch {
    // Nothing to do — an orphaned snapshot is harmless.
  }
}
