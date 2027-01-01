import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import DevotionalView from "../../components/DevotionalView";
import { NoticeState } from "../../components/states";
import { fetchAdminDevotionals } from "../../lib/api";
import {
  devotionalSchema,
  fieldErrorsFrom,
  type DevotionalInput,
} from "../../lib/devotional-schema";
import { formatDate } from "../../lib/format";
import { loadPreview, type PreviewHandoff } from "../../lib/preview";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Read-only preview of a devotional exactly as the public pages render it
 * (same DevotionalView component — so preview and publication cannot drift
 * apart). The values come from the snapshot the form saved when Preview was
 * pressed; nothing here talks to the write API.
 */
export default function PreviewPage() {
  const navigate = useNavigate();

  // Read once, purely — the owning form clears the snapshot after its next
  // successful save (see src/lib/preview.ts).
  const [handoff] = useState<PreviewHandoff | null>(() =>
    loadPreview(window.sessionStorage),
  );

  // The server's today, only to phrase when the devotional will appear.
  // Purely informational: the preview renders fine without it.
  const listQuery = useQuery({
    queryKey: ["admin", "devotionals"],
    queryFn: fetchAdminDevotionals,
  });

  if (handoff === null) {
    return (
      <NoticeState
        title="Nothing to preview"
        message="Open a devotional form, type your entry, then choose Preview to see it here."
      >
        <Link
          to="/admin/new"
          className="font-medium text-stone-900 underline underline-offset-4"
        >
          New devotional
        </Link>
        <Link
          to="/admin/bulk"
          className="font-medium text-stone-600 underline underline-offset-4"
        >
          Bulk entry
        </Link>
      </NoticeState>
    );
  }

  const raw = handoff.values;

  // Render what would actually be stored: schema-trimmed values when the
  // entry is valid, the raw text when it is not (the preview must not hide
  // half-typed work — the checklist below says what still needs fixing).
  const parsed = devotionalSchema.safeParse(raw);
  const content: DevotionalInput = parsed.success ? parsed.data : raw;
  const missing = parsed.success ? {} : fieldErrorsFrom(parsed.error);

  const dateLabel = DATE_PATTERN.test(content.publish_date)
    ? formatDate(content.publish_date)
    : "No date set";

  // When this would appear on the public site, phrased from the server's
  // date — never the browser clock.
  const today = listQuery.data?.today;
  let scheduleNote: string | null = null;
  if (today !== undefined && DATE_PATTERN.test(content.publish_date)) {
    if (content.publish_date < today) {
      scheduleNote = "its date has passed, so it appears immediately";
    } else if (content.publish_date === today) {
      scheduleNote = "it appears as today's devotional";
    } else {
      scheduleNote = `it is scheduled for ${formatDate(content.publish_date)}`;
    }
  }

  const missingMessages = Object.values(missing);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to={handoff.returnTo}
            className="text-sm font-medium text-stone-600 underline underline-offset-4 hover:text-stone-900"
          >
            ← Back to edit
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 md:text-3xl">
            Preview
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Exactly how readers will see this devotional. Nothing has been
            saved yet.
          </p>
        </div>
        <Link
          to="/admin"
          className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
        >
          Dashboard
        </Link>
      </div>

      {missingMessages.length > 0 ? (
        <p
          role="alert"
          className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200"
        >
          Still needed before saving: {missingMessages.join(" · ")}
        </p>
      ) : null}

      {/* DevotionalView renders the card itself, so preview and the
          public pages show byte-for-byte the same markup. */}
      <DevotionalView
        devotional={{
          publish_date: content.publish_date,
          title: content.title,
          scripture_reference: content.scripture_reference,
          scripture_text: content.scripture_text || null,
          body: content.body,
          reflection: content.reflection || null,
          prayer: content.prayer || null,
        }}
        eyebrow="Preview"
        dateLabel={dateLabel}
        note={
          scheduleNote === null
            ? "Not saved yet — go back and choose Save to publish this."
            : `Not saved yet — once saved, ${scheduleNote}.`
        }
      />

      <div className="mt-6 flex items-center justify-between gap-3">
        <Link
          to="/admin"
          className="text-sm font-medium text-stone-600 underline underline-offset-4 hover:text-stone-900"
        >
          ← Dashboard
        </Link>
        <button
          type="button"
          onClick={() => navigate(handoff.returnTo)}
          className="rounded-xl bg-stone-900 px-5 py-2.5 font-medium text-white transition hover:bg-stone-700"
        >
          Back to edit
        </button>
      </div>
    </div>
  );
}
