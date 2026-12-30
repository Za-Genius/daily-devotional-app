import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { ErrorState, LoadingState, NoticeState } from "../components/states";
import { fetchArchive } from "../lib/api";
import type { ListEntry } from "../lib/api-types";
import { formatMonth, formatShortDate } from "../lib/format";

function parsePage(raw: string | null): number {
  if (raw !== null && /^\d+$/.test(raw) && Number(raw) >= 1) {
    return Number(raw);
  }
  return 1;
}

/** Group already-sorted rows into contiguous month sections. */
function groupByMonth(items: ListEntry[]): Array<{
  month: string;
  items: ListEntry[];
}> {
  const groups: Array<{ month: string; items: ListEntry[] }> = [];
  for (const item of items) {
    const month = formatMonth(item.publish_date);
    const last = groups[groups.length - 1];
    if (last && last.month === month) {
      last.items.push(item);
    } else {
      groups.push({ month, items: [item] });
    }
  }
  return groups;
}

export default function ArchivePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get("page"));

  const archiveQuery = useQuery({
    queryKey: ["archive", page],
    queryFn: () => fetchArchive(page),
  });

  function goToPage(nextPage: number) {
    setSearchParams({ page: String(nextPage) });
    window.scrollTo({ top: 0 });
  }

  if (archiveQuery.isPending) {
    return <LoadingState label="Loading archive" />;
  }

  if (archiveQuery.isError) {
    return (
      <ErrorState
        message={archiveQuery.error.message || "Something went wrong."}
        onRetry={() => archiveQuery.refetch()}
      />
    );
  }

  const { items, total, total_pages } = archiveQuery.data;

  if (total === 0) {
    return (
      <NoticeState
        title="Archive is empty"
        message="No devotionals have been published yet. Once one is published it will show up here, newest first."
      >
        <Link
          to="/"
          className="font-medium text-stone-900 underline underline-offset-4"
        >
          Go to today&apos;s devotional
        </Link>
      </NoticeState>
    );
  }

  const groups = groupByMonth(items);

  return (
    <div>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900 md:text-3xl">
          Archive
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          {total} devotional{total === 1 ? "" : "s"}, newest first
        </p>
      </header>

      <div className="mt-8 space-y-10">
        {groups.map((group) => (
          <section key={group.month} aria-label={group.month}>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
              {group.month}
            </h2>
            <ul className="mt-3 divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white">
              {group.items.map((entry) => (
                <li key={entry.publish_date}>
                  <Link
                    to={`/devotional/${entry.publish_date}`}
                    className="flex items-baseline justify-between gap-4 px-4 py-4 transition hover:bg-stone-100"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-stone-900">
                        {entry.title}
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-stone-500">
                        {entry.scripture_reference}
                      </span>
                    </span>
                    <time
                      dateTime={entry.publish_date}
                      className="shrink-0 text-sm text-stone-500"
                    >
                      {formatShortDate(entry.publish_date)}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {total_pages > 1 ? (
        <nav
          aria-label="Archive pagination"
          className="mt-8 flex items-center justify-between gap-3"
        >
          <button
            type="button"
            onClick={() => goToPage(page - 1)}
            disabled={page <= 1}
            className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Newer
          </button>
          <span className="text-sm text-stone-500">
            Page {page} of {total_pages}
          </span>
          <button
            type="button"
            onClick={() => goToPage(page + 1)}
            disabled={page >= total_pages}
            className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Older →
          </button>
        </nav>
      ) : null}
    </div>
  );
}
