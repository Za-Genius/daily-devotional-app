/** Response shapes of the public devotional API (AGENTS.md).
 *
 * Non-2xx responses throw ApiError in src/lib/api.ts, so only the success
 * shapes are modelled here.
 */

/** Full devotional as returned by /today and /:date. */
export type Devotional = {
  id: number;
  publish_date: string;
  title: string;
  scripture_reference: string;
  scripture_text: string | null;
  body: string;
  /** Nullable: rows written before the reflection column still load. */
  reflection: string | null;
  prayer: string | null;
};

/** List row: date, title and scripture reference only (core rule 3). */
export type ListEntry = {
  publish_date: string;
  title: string;
  scripture_reference: string;
};

export type TodayResponse = {
  today: string;
  is_today: boolean;
  devotional: Devotional;
};

export type DevotionalResponse = { devotional: Devotional };

export type ListResponse = {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
  items: ListEntry[];
  /** Present only when the request had around=DATE. */
  around?: string;
  prev_date?: string | null;
  next_date?: string | null;
};

/* ---- Admin API ---- */

/** Server-computed from the date in APP_TIMEZONE — never the visitor's. */
export type AdminStatus = "published" | "today" | "scheduled";

export type AdminListEntry = {
  id: number;
  publish_date: string;
  title: string;
  scripture_reference: string;
  status: AdminStatus;
};

export type AdminListResponse = {
  /** The server's current date — use it for form defaults. */
  today: string;
  items: AdminListEntry[];
};

export type AdminDevotionalResponse = { devotional: Devotional };

/** One bad entry inside a bulk submission: which card, which fields. */
export type BulkEntryError = {
  index: number;
  fields: Record<string, string>;
};

export type BulkCreateResponse = {
  created: number;
  ids: number[];
};
