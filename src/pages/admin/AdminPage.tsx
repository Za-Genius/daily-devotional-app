import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { adminLogout } from "../../lib/api";

/**
 * Placeholder for the admin area; the devotional management UI (list,
 * new/edit, bulk entry) arrives in the next phase.
 */
export default function AdminPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const logoutMutation = useMutation({
    mutationFn: adminLogout,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["admin", "me"] });
      navigate("/admin/login", { replace: true });
    },
  });

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 md:text-3xl">
            Admin
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Signed in — session valid for 30 days.
          </p>
        </div>
        <button
          type="button"
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-60"
        >
          {logoutMutation.isPending ? "Signing out…" : "Sign out"}
        </button>
      </div>

      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6">
        <h2 className="font-semibold text-stone-900">Devotional management</h2>
        <p className="mt-2 text-stone-600">
          The list, create/edit forms and bulk entry are coming in the next
          phase. Until then, the API endpoints behind this page already require
          the session you just established.
        </p>
      </div>
    </div>
  );
}
