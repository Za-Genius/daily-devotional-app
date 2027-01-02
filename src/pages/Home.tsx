import { useQuery } from "@tanstack/react-query";
import DevotionalView from "../components/DevotionalView";
import PrevNextNav from "../components/PrevNextNav";
import { EmptyState, ErrorState, LoadingState } from "../components/states";
import { ApiError, fetchAround, fetchToday } from "../lib/api";
import { formatDate } from "../lib/format";

export default function Home() {
  const todayQuery = useQuery({
    queryKey: ["today"],
    queryFn: fetchToday,
  });

  const devotional =
    todayQuery.data !== undefined ? todayQuery.data.devotional : null;

  const aroundQuery = useQuery({
    queryKey: ["around", devotional?.publish_date],
    queryFn: () => fetchAround(devotional!.publish_date),
    enabled: devotional !== null,
  });

  if (todayQuery.isPending) {
    return <LoadingState label="Loading today's devotional" />;
  }

  if (todayQuery.isError) {
    // 404 means no devotional has ever been published (core rule 5's
    // counterpart: nothing to show at all).
    if (todayQuery.error instanceof ApiError && todayQuery.error.status === 404) {
      return (
        <EmptyState
          title="No devotionals yet"
          message="The first devotional hasn't been published yet. Please check back soon."
        />
      );
    }
    return (
      <ErrorState
        message={todayQuery.error.message || "Something went wrong."}
        onRetry={() => todayQuery.refetch()}
      />
    );
  }

  const { is_today, devotional: shown } = todayQuery.data;

  return (
    <div>
      <DevotionalView
        devotional={shown}
        eyebrow={is_today ? "Today" : "Most recent devotional"}
        dateLabel={formatDate(shown.publish_date)}
        isToday={is_today}
        note={
          is_today
            ? undefined
            : "There's no devotional for today yet — showing the most recent one instead."
        }
      />

      <PrevNextNav
        prevDate={aroundQuery.data?.prev_date}
        nextDate={aroundQuery.data?.next_date}
      />
    </div>
  );
}
