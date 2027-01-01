import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import { useState } from "react";
import DevotionalForm from "../../components/DevotionalForm";
import { ErrorState, LoadingState } from "../../components/states";
import {
  createDevotional,
  fetchAdminDevotionals,
} from "../../lib/api";
import type { DevotionalInput } from "../../lib/devotional-schema";
import {
  clearPreview,
  previewValuesFor,
  savePreview,
} from "../../lib/preview";

const ROUTE = "/admin/new";

export default function NewDevotionalPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Text left over from the last preview of THIS form (sessionStorage) —
  // restoring it means Preview → Back never loses typed work. Pure read.
  const [snapshot] = useState(() =>
    previewValuesFor(window.sessionStorage, ROUTE),
  );

  // The server's today (Africa/Lagos) is the default date — never the
  // browser clock. Shares the cache with the dashboard.
  const listQuery = useQuery({
    queryKey: ["admin", "devotionals"],
    queryFn: fetchAdminDevotionals,
  });

  const createMutation = useMutation({
    mutationFn: createDevotional,
    onSuccess: () => {
      // The unsent snapshot has become a real row — drop it (the same
      // "clear only after a successful save" rule as the bulk draft).
      clearPreview(window.sessionStorage);
      queryClient.invalidateQueries({ queryKey: ["admin", "devotionals"] });
      navigate("/admin");
    },
  });

  if (listQuery.isPending) {
    return <LoadingState label="Loading" />;
  }

  if (listQuery.isError) {
    return (
      <ErrorState
        message={listQuery.error.message || "Something went wrong."}
        onRetry={() => listQuery.refetch()}
      />
    );
  }

  const initialValues: DevotionalInput = snapshot ?? {
    publish_date: listQuery.data.today,
    title: "",
    scripture_reference: "",
    scripture_text: "",
    body: "",
    reflection: "",
    prayer: "",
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
          New devotional
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Published on its date; a future date schedules it.
        </p>
      </div>

      <DevotionalForm
        initialValues={initialValues}
        submitLabel="Save devotional"
        submitting={createMutation.isPending}
        errorMessage={
          createMutation.isError
            ? createMutation.error.message || "Save failed."
            : null
        }
        onSubmit={(values) => createMutation.mutate(values)}
        onPreview={(values) => {
          savePreview(window.sessionStorage, { values, returnTo: ROUTE });
          navigate("/admin/preview");
        }}
      />
    </div>
  );
}
