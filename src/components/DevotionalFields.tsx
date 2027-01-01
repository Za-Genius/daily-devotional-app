import type { ReactNode } from "react";
import type { DevotionalInput } from "../lib/devotional-schema";

export function Field({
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
 * The seven devotional fields in publication order — Title, Read, Key
 * verse, Devotion, Reflect, Pray — shared by the single new/edit form and
 * every bulk entry card. Fully controlled: values and errors come from the
 * parent, which decides when to validate. `idPrefix` keeps ids unique when
 * several cards render on one page.
 */
export default function DevotionalFields({
  values,
  errors,
  onChange,
  idPrefix = "",
  className = "space-y-5",
}: {
  values: DevotionalInput;
  errors: Record<string, string>;
  onChange: <K extends keyof DevotionalInput>(
    field: K,
    value: DevotionalInput[K],
  ) => void;
  idPrefix?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Field
        label="Publish date"
        htmlFor={`${idPrefix}publish_date`}
        hint="The devotional appears on this date (Africa/Lagos). Future dates are scheduled."
        error={errors.publish_date}
      >
        <input
          id={`${idPrefix}publish_date`}
          name={`${idPrefix}publish_date`}
          type="date"
          required
          value={values.publish_date}
          onChange={(event) => onChange("publish_date", event.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        label="Title"
        htmlFor={`${idPrefix}title`}
        error={errors.title}
      >
        <input
          id={`${idPrefix}title`}
          name={`${idPrefix}title`}
          type="text"
          required
          value={values.title}
          onChange={(event) => onChange("title", event.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        label="Read"
        htmlFor={`${idPrefix}scripture_reference`}
        error={errors.scripture_reference}
      >
        <input
          id={`${idPrefix}scripture_reference`}
          name={`${idPrefix}scripture_reference`}
          type="text"
          required
          placeholder="e.g. Philippians 4:6-7"
          value={values.scripture_reference}
          onChange={(event) =>
            onChange("scripture_reference", event.target.value)
          }
          className={inputClass}
        />
      </Field>

      <Field
        label="Key verse"
        htmlFor={`${idPrefix}scripture_text`}
        hint="Optional."
        error={errors.scripture_text}
      >
        <textarea
          id={`${idPrefix}scripture_text`}
          name={`${idPrefix}scripture_text`}
          rows={2}
          value={values.scripture_text ?? ""}
          onChange={(event) => onChange("scripture_text", event.target.value)}
          className={textareaClass}
        />
      </Field>

      <Field
        label="Devotion"
        htmlFor={`${idPrefix}body`}
        error={errors.body}
      >
        <textarea
          id={`${idPrefix}body`}
          name={`${idPrefix}body`}
          rows={10}
          required
          value={values.body}
          onChange={(event) => onChange("body", event.target.value)}
          className={textareaClass}
        />
      </Field>

      <Field
        label="Reflect"
        htmlFor={`${idPrefix}reflection`}
        error={errors.reflection}
      >
        <textarea
          id={`${idPrefix}reflection`}
          name={`${idPrefix}reflection`}
          rows={4}
          required
          value={values.reflection}
          onChange={(event) => onChange("reflection", event.target.value)}
          className={textareaClass}
        />
      </Field>

      <Field
        label="Pray"
        htmlFor={`${idPrefix}prayer`}
        hint="Optional."
        error={errors.prayer}
      >
        <textarea
          id={`${idPrefix}prayer`}
          name={`${idPrefix}prayer`}
          rows={3}
          value={values.prayer ?? ""}
          onChange={(event) => onChange("prayer", event.target.value)}
          className={textareaClass}
        />
      </Field>
    </div>
  );
}
