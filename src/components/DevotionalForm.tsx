import { useState, type FormEvent, type ReactNode } from "react";
import {
  devotionalSchema,
  fieldErrorsFrom,
  type DevotionalInput,
} from "../lib/devotional-schema";

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-stone-700"
      >
        {label}
      </label>
      {hint ? (
        <p className="mt-0.5 text-xs text-stone-500">{hint}</p>
      ) : null}
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const inputClass =
  "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-stone-500 focus:ring-2 focus:ring-stone-200";

const textareaClass = `${inputClass} font-serif leading-7`;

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
}: {
  initialValues: DevotionalInput;
  submitLabel: string;
  submitting: boolean;
  /** Server-side failure to display above the buttons. */
  errorMessage?: string | null;
  /** Per-field messages the server returned with a 400. */
  errorMessageFields?: Record<string, string> | null;
  onSubmit: (values: DevotionalInput) => void;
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
      <Field
        label="Publish date"
        htmlFor="publish_date"
        hint="The devotional appears on this date (Africa/Lagos). Future dates are scheduled."
        error={errors.publish_date}
      >
        <input
          id="publish_date"
          name="publish_date"
          type="date"
          required
          value={values.publish_date}
          onChange={(event) => update("publish_date", event.target.value)}
          className={inputClass}
        />
      </Field>

      <Field label="Title" htmlFor="title" error={errors.title}>
        <input
          id="title"
          name="title"
          type="text"
          required
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        label="Scripture reference"
        htmlFor="scripture_reference"
        error={errors.scripture_reference}
      >
        <input
          id="scripture_reference"
          name="scripture_reference"
          type="text"
          required
          placeholder="e.g. Philippians 4:6-7"
          value={values.scripture_reference}
          onChange={(event) =>
            update("scripture_reference", event.target.value)
          }
          className={inputClass}
        />
      </Field>

      <Field
        label="Scripture text"
        htmlFor="scripture_text"
        hint="Optional."
        error={errors.scripture_text}
      >
        <textarea
          id="scripture_text"
          name="scripture_text"
          rows={2}
          value={values.scripture_text ?? ""}
          onChange={(event) => update("scripture_text", event.target.value)}
          className={textareaClass}
        />
      </Field>

      <Field label="Body" htmlFor="body" error={errors.body}>
        <textarea
          id="body"
          name="body"
          rows={10}
          required
          value={values.body}
          onChange={(event) => update("body", event.target.value)}
          className={textareaClass}
        />
      </Field>

      <Field
        label="Prayer"
        htmlFor="prayer"
        hint="Optional."
        error={errors.prayer}
      >
        <textarea
          id="prayer"
          name="prayer"
          rows={3}
          value={values.prayer ?? ""}
          onChange={(event) => update("prayer", event.target.value)}
          className={textareaClass}
        />
      </Field>

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200"
        >
          {errorMessage}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-3 pt-2">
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
