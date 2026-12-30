import type { ReactNode } from "react";

/** Pulsing skeleton used while queries load. */
export function LoadingState({
  label = "Loading",
}: {
  label?: string;
}) {
  return (
    <div role="status" aria-label={label} className="animate-pulse">
      <span className="sr-only">{label}…</span>
      <div className="h-4 w-40 rounded bg-stone-200" />
      <div className="mt-4 h-9 w-3/4 rounded bg-stone-200" />
      <div className="mt-3 h-4 w-56 rounded bg-stone-200" />
      <div className="mt-8 space-y-3">
        <div className="h-4 w-full rounded bg-stone-200" />
        <div className="h-4 w-11/12 rounded bg-stone-200" />
        <div className="h-4 w-10/12 rounded bg-stone-200" />
        <div className="h-4 w-full rounded bg-stone-200" />
      </div>
    </div>
  );
}

/** Failure state with a retry button. */
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 p-5"
    >
      <h2 className="font-semibold text-red-900">Couldn&apos;t load this page</h2>
      <p className="mt-1 text-sm text-red-700">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-xl bg-red-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
      >
        Try again
      </button>
    </div>
  );
}

/** Neutral empty state, e.g. before the first devotional is published. */
export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center">
      <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
      <p className="mt-2 text-stone-600">{message}</p>
    </div>
  );
}

/** "Not found" style notice with optional action links. */
export function NoticeState({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center">
      <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
      <p className="mt-2 text-stone-600">{message}</p>
      {children ? (
        <div className="mt-4 flex flex-wrap justify-center gap-3 text-sm">
          {children}
        </div>
      ) : null}
    </div>
  );
}
