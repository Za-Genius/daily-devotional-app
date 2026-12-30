import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { LoadingState } from "../../components/states";
import { ApiError, adminLogin, fetchAdminMe } from "../../lib/api";

function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Incorrect password.";
    if (error.status === 429) {
      return "Too many attempts. Please wait a minute and try again.";
    }
    if (error.status >= 500) return "Login is unavailable right now.";
  }
  return "Something went wrong. Please try again.";
}

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Already signed in? Go straight to the admin area.
  const meQuery = useQuery({
    queryKey: ["admin", "me"],
    queryFn: fetchAdminMe,
    retry: false,
  });

  useEffect(() => {
    if (meQuery.data !== undefined) {
      navigate("/admin", { replace: true });
    }
  }, [meQuery.data, navigate]);

  const loginMutation = useMutation({
    mutationFn: () => adminLogin(password),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "me"] });
      navigate("/admin", { replace: true });
    },
  });

  if (meQuery.isPending) {
    return <LoadingState label="Checking your session" />;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    loginMutation.mutate();
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
        Admin sign in
      </h1>
      <p className="mt-1 text-sm text-stone-500">
        For the author of the devotionals.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-stone-700"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
          />
        </div>

        {loginMutation.isError ? (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200"
          >
            {loginErrorMessage(loginMutation.error)}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="w-full rounded-xl bg-stone-900 px-4 py-2.5 font-medium text-white transition hover:bg-stone-700 disabled:opacity-60"
        >
          {loginMutation.isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
