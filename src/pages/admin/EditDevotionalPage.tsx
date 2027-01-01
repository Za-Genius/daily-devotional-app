import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import DevotionalForm from "../../components/DevotionalForm";
import {
  ErrorState,
  LoadingState,
  NoticeState,
} from "../../components/states";
import {
  ApiError,
  fetchAdminDevotional,
  updateDevotional,
} from "../../lib/api";
import type { DevotionalInput } from "../../lib/devotional-schema";
import { formatDate } from "../../lib/format";
import {
  clearPreview,
  previewValuesFor,
  savePreview,
} from "../../lib/preview";

export default function EditDevotionalPage() {
  const { id } = useParams<{ id: string }>();
  const valid = id !== undefined && /^\d+$/.test(id) && Number(id) > 0;
  const route = valid ? `/admin/edit/${id}` : null;

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Unsent text left over from this record's own preview — preferred over
  // the stored row so Preview → Back never loses edits. Pure read.
  const [snapshot] = useState(() =>
    route === null ? null : previewValuesFor(window.sessionStorage, route),
  );

  const detailQuery = useQuery({
    queryKey: ["admin", "devotional", id],
    queryFn: () => fetchAdminDevotional(Number(id)),
    enabled: valid,
  });

  const updateMutation = useMutation({
    mutationFn: (values: DevotionalInput) =>
      updateDevotional(Number(id), values),
    onSuccess: () => {
      // The unsent snapshot is now stored — drop it (same rule as the
      // bulk form's draft: clear only after a successful save).
      clearPreview(window.sessionStorage);
      queryClient.invalidateQueries({ queryKey: ["admin", "devotionals"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "devotional", id] });
      navigate("/admin");
    },
  });

  if (!valid) {
    return (
      <NoticeState
        title="Invalid devotional"
        message="That link doesn't point at a devotional."
      >
        <Link
          to="/admin"
          className="font-medium text-stone-900 underline underline-offset-4"
        >
          Back to dashboard
        </Link>
      </NoticeState>
    );
  }

  if (detailQuery.isPending) {
    return <LoadingState label="Loading devotional" />;
  }

  if (detailQuery.isError) {
    if (
      detailQuery.error instanceof ApiError &&
      detailQuery.error.status === 404
    ) {
      return (
        <NoticeState
          title="Devotional not found"
          message="It may have been deleted."
        >
          <Link
            to="/admin"
            className="font-medium text-stone-900 underline underline-offset-4"
          >
            Back to dashboard
          </Link>
        </NoticeState>
      );
    }
    return (
      <ErrorState
        message={detailQuery.error.message || "Something went wrong."}
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const { devotional } = detailQuery.data;

  const initialValues: DevotionalInput = snapshot ?? {
    publish_date: devotional.publish_date,
    title: devotional.title,
    scripture_reference: devotional.scripture_reference,
    scripture_text: devotional.scripture_text ?? "",
    body: devotional.body,
    reflection: devotional.reflection ?? "",
    prayer: devotional.prayer ?? "",
  };

  return (
    <div>
      <div className="mb-6">
        <Link
          to="/admin"
          className="text-sm font-medium text-stone-600 underline underline-offset-4 hover:text-stone-900"
        >
          ← Back to dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 md:text-3xl">
          Edit devotional
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Originally published {formatDate(devotional.publish_date)}.
        </p>
      </div>

      <DevotionalForm
        initialValues={initialValues}
        submitLabel="Save changes"
        submitting={updateMutation.isPending}
        errorMessage={
          updateMutation.isError
            ? updateMutation.error.message || "Save failed."
            : null
        }
        onSubmit={(values) => updateMutation.mutate(values)}
        onPreview={(values) => {
          if (route === null) return;
          savePreview(window.sessionStorage, { values, returnTo: route });
          navigate("/admin/preview");
        }}
      />
    </div>
  );
}
