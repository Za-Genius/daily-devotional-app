import { useState, type FormEvent } from "react";
import {
  devotionalSchema,
  fieldErrorsFrom,
  type DevotionalInput,
} from "../lib/devotional-schema";
import DevotionalFields from "./DevotionalFields";

/**
 * The new/edit devotional form. Values live in this component: on a server
 * error (including a 409 date clash) only the error message changes — the
 * form is never cleared (AGENTS.md / Phase 5 requirement).
 */
export default function DevotionalForm({
  initialValues,
  submitLabel,
  submitting,
  errorMessage,
  errorMessageFields,
  onSubmit,
  onPreview,
}: {
  initialValues: DevotionalInput;
  submitLabel: string;
  submitting: boolean;
  /** Server-side failure to display above the buttons. */
  errorMessage?: string | null;
  /** Per-field messages the server returned with a 400. */
  errorMessageFields?: Record<string, string> | null;
  onSubmit: (values: DevotionalInput) => void;
  /**
   * When provided, shows a Preview button that hands the CURRENT form
   * state (even partial) to the preview page — no validation first, so a
   * half-typed entry can be inspected too.
   */
  onPreview?: (values: DevotionalInput) => void;
}) {
  const [values, setValues] = useState<DevotionalInput>(initialValues);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  const errors: Record<string, string> = {
    ...clientErrors,
    ...(errorMessageFields ?? {}),
  };

  function update<K extends keyof DevotionalInput>(
    field: K,
    value: DevotionalInput[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setClientErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = devotionalSchema.safeParse(values);
    if (!parsed.success) {
      setClientErrors(fieldErrorsFrom(parsed.error));
      return;
    }
    setClientErrors({});
    onSubmit(parsed.data);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <DevotionalFields values={values} errors={errors} onChange={update} />

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200"
        >
          {errorMessage}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-3 pt-2">
        {onPreview ? (
          <button
            type="button"
            onClick={() => onPreview(values)}
            className="rounded-xl border border-stone-300 bg-white px-5 py-2.5 font-medium text-stone-700 transition hover:bg-stone-100"
          >
            Preview
          </button>
        ) : null}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-stone-900 px-5 py-2.5 font-medium text-white transition hover:bg-stone-700 disabled:opacity-60"
        >
          {submitting ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
