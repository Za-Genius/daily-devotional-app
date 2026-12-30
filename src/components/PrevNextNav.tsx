import { Link } from "react-router";
import { formatShortDate } from "../lib/format";

/**
 * Prev/next links between available days. Dates come from the server's
 * around= query, which never returns a future date, so these links can
 * never point at an unpublished devotional.
 */
export default function PrevNextNav({
  prevDate,
  nextDate,
}: {
  prevDate?: string | null;
  nextDate?: string | null;
}) {
  if (!prevDate && !nextDate) {
    return null;
  }

  return (
    <nav
      aria-label="Previous and next devotionals"
      className="mt-10 flex items-stretch justify-between gap-3 border-t border-stone-200 pt-6"
    >
      {prevDate ? (
        <Link
          to={`/devotional/${prevDate}`}
          className="group min-w-0 flex-1 rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-stone-300 hover:bg-stone-100"
        >
          <span className="block text-xs font-medium uppercase tracking-wider text-stone-500">
            ← Previous
          </span>
          <span className="mt-1 block truncate font-medium text-stone-900">
            {formatShortDate(prevDate)}
          </span>
        </Link>
      ) : (
        <span aria-hidden="true" className="flex-1" />
      )}

      {nextDate ? (
        <Link
          to={`/devotional/${nextDate}`}
          className="group min-w-0 flex-1 rounded-2xl border border-stone-200 bg-white p-4 text-right transition hover:border-stone-300 hover:bg-stone-100"
        >
          <span className="block text-xs font-medium uppercase tracking-wider text-stone-500">
            Next →
          </span>
          <span className="mt-1 block truncate font-medium text-stone-900">
            {formatShortDate(nextDate)}
          </span>
        </Link>
      ) : (
        <span aria-hidden="true" className="flex-1" />
      )}
    </nav>
  );
}
