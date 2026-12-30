import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet } from "react-router";
import { ApiError, fetchAdminMe } from "../lib/api";
import { ErrorState, LoadingState } from "./states";

/**
 * Convenience guard for the /admin subtree: the API middleware is the real
 * protection (AGENTS.md), this only avoids rendering admin chrome to
 * visitors without a session.
 */
export default function RequireAuth() {
  const meQuery = useQuery({
    queryKey: ["admin", "me"],
    queryFn: fetchAdminMe,
    retry: false,
  });

  if (meQuery.isPending) {
    return <LoadingState label="Checking your session" />;
  }

  if (meQuery.isError) {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      return <Navigate to="/admin/login" replace />;
    }
    return (
      <ErrorState
        message={meQuery.error.message || "Something went wrong."}
        onRetry={() => meQuery.refetch()}
      />
    );
  }

  return <Outlet />;
}
