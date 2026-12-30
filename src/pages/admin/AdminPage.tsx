import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ErrorState, LoadingState, NoticeState } from "../../components/states";
import {
  adminLogout,
  deleteDevotional,
  fetchAdminDevotionals,
} from "../../lib/api";
import type { AdminListEntry, AdminStatus } from "../../lib/api-types";
import { formatDate } from "../../lib/format";

const STATUS_LABELS: Record<AdminStatus, string> = {
  published: "Published",
  today: "Today",
  scheduled: "Scheduled",
};

const STATUS_CLASSES: Record<AdminStatus, string> = {
  published: "bg-stone-100 text-stone-700 ring-stone-200",
  today: "bg-emerald-100 text-emerald-900 ring-emerald-200",
  scheduled: "bg-sky-50 text-sky-900 ring-sky-200",
};

function StatusBadge({ status }: { status: AdminStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${STATUS_CLASSES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export default function AdminPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const listQuery = useQuery({
    queryKey: ["admin", "devotionals"],
    queryFn: fetchAdminDevotionals,
  });

  const [pendingDelete, setPendingDelete] = useState<AdminListEntry | null>(
    null,
  );

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDevotional(id),
    onSuccess: () => {
      setPendingDelete(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "devotionals"] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: adminLogout,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["admin", "me"] });
      navigate("/admin/login", { replace: true });
    },
  });

  // Escape closes the delete dialog.
  useEffect(() => {
    if (pendingDelete === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPendingDelete(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDelete]);

  function closeDeleteDialog() {
    if (!deleteMutation.isPending) {
      setPendingDelete(null);
      deleteMutation.reset();
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 md:text-3xl">
            Admin
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {listQuery.data
              ? `Server date: ${formatDate(listQuery.data.today)}`
              : "Loading server date…"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/new"
            className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-700"
          >
            New devotional
          </Link>
          <Link
            to="/admin/bulk"
            className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
          >
            Bulk entry
          </Link>
          <button
            type="button"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-60"
          >
            {logoutMutation.isPending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>

      <div className="mt-8">
        {listQuery.isPending ? (
          <LoadingState label="Loading devotionals" />
        ) : listQuery.isError ? (
          <ErrorState
            message={listQuery.error.message || "Something went wrong."}
            onRetry={() => listQuery.refetch()}
          />
        ) : listQuery.data.items.length === 0 ? (
          <NoticeState
            title="No devotionals yet"
            message="Create the first one — it will appear on the site on its publish date."
          >
            <Link
              to="/admin/new"
              className="font-medium text-stone-900 underline underline-offset-4"
            >
              New devotional
            </Link>
          </NoticeState>
        ) : (
          <ul className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white">
            {listQuery.data.items.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center gap-3 px-4 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <time
                      dateTime={entry.publish_date}
                      className="text-sm text-stone-500"
                    >
                      {formatDate(entry.publish_date)}
                    </time>
                    <StatusBadge status={entry.status} />
                  </div>
                  <p className="mt-1 truncate font-medium text-stone-900">
                    {entry.title}
                  </p>
                  <p className="truncate text-sm text-stone-500">
                    {entry.scripture_reference}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    to={`/admin/edit/${entry.id}`}
                    className="rounded-xl border border-stone-300 bg-white px-3.5 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      deleteMutation.reset();
                      setPendingDelete(entry);
                    }}
                    className="rounded-xl border border-red-200 bg-white px-3.5 py-1.5 text-sm font-medium text-red-800 transition hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pendingDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 p-4 sm:items-center"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDeleteDialog();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2
              id="delete-dialog-title"
              className="text-lg font-semibold text-stone-900"
            >
              Delete this devotional?
            </h2>
            <p className="mt-2 text-stone-600">
              <span className="font-medium text-stone-900">
                {pendingDelete.title}
              </span>{" "}
              ({formatDate(pendingDelete.publish_date)}) will be permanently
              removed from the site.
            </p>

            {deleteMutation.isError ? (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200"
              >
                {deleteMutation.error.message || "Delete failed."}
              </p>
            ) : null}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeDeleteDialog}
                disabled={deleteMutation.isPending}
                className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(pendingDelete.id)}
                disabled={deleteMutation.isPending}
                className="rounded-xl bg-red-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800 disabled:opacity-60"
              >
                {deleteMutation.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
