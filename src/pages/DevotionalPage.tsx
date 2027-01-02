import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import DevotionalView from "../components/DevotionalView";
import PrevNextNav from "../components/PrevNextNav";
import {
  ErrorState,
  LoadingState,
  NoticeState,
} from "../components/states";
import { ApiError, fetchAround, fetchDevotional, fetchToday } from "../lib/api";
import { formatDate } from "../lib/format";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export default function DevotionalPage() {
  const { date } = useParams<{ date: string }>();
  const valid = date !== undefined && DATE_PATTERN.test(date);

  const devotionalQuery = useQuery({
    queryKey: ["devotional", date],
    queryFn: () => fetchDevotional(date!),
    enabled: valid,
  });

  const aroundQuery = useQuery({
    queryKey: ["around", date],
    queryFn: () => fetchAround(date!),
    enabled: valid && devotionalQuery.isSuccess,
  });

  // The SERVER's current date (APP_TIMEZONE) — used only to decide
  // whether the devotional on screen is today's, which words the
  // partner modal's share button. The visitor's clock is never used.
  // Cached after Home, so this is usually free; a failure just means
  // the button reads "Share this devotional".
  const todayQuery = useQuery({
    queryKey: ["today"],
    queryFn: fetchToday,
    enabled: valid && devotionalQuery.isSuccess,
  });

  if (!valid) {
    return (
      <NoticeState
        title="Invalid date"
        message="A devotional date looks like 2026-12-30."
      >
        <Link to="/" className="font-medium text-stone-900 underline underline-offset-4">
          Go to today&apos;s devotional
        </Link>
      </NoticeState>
    );
  }

  if (devotionalQuery.isPending) {
    return <LoadingState label="Loading devotional" />;
  }

  if (devotionalQuery.isError) {
    // 404 covers missing dates and future dates alike — the API never
    // reveals a future devotional (core rule 4).
    if (
      devotionalQuery.error instanceof ApiError &&
      devotionalQuery.error.status === 404
    ) {
      return (
        <NoticeState
          title="Devotional not found"
          message="There's no devotional for that date. It may not have been published yet."
        >
          <Link
            to="/"
            className="font-medium text-stone-900 underline underline-offset-4"
          >
            Go to today&apos;s devotional
          </Link>
          <Link
            to="/archive"
            className="font-medium text-stone-600 underline underline-offset-4"
          >
            Browse the archive
          </Link>
        </NoticeState>
      );
    }
    return (
      <ErrorState
        message={devotionalQuery.error.message || "Something went wrong."}
        onRetry={() => devotionalQuery.refetch()}
      />
    );
  }

  const { devotional } = devotionalQuery.data;

  return (
    <div>
      <DevotionalView
        devotional={devotional}
        eyebrow="Devotional"
        dateLabel={formatDate(devotional.publish_date)}
        isToday={todayQuery.data?.today === devotional.publish_date}
      />

      <p className="mt-8 text-sm">
        <Link
          to="/"
          className="font-medium text-stone-600 underline underline-offset-4 hover:text-stone-900"
        >
          ← Back to today
        </Link>
      </p>

      <PrevNextNav
        prevDate={aroundQuery.data?.prev_date}
        nextDate={aroundQuery.data?.next_date}
      />
    </div>
  );
}
