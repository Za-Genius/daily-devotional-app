import type { Devotional } from "../lib/api-types";
import { confessionsFor } from "../lib/confessions";

/** A devotional's content — id excluded so unsaved previews can render
 * through the very same markup the public pages use. */
export type DevotionalContent = Omit<Devotional, "id">;

/**
 * Renders one devotional as plain text with preserved line breaks
 * (AGENTS.md core rule 6 — no HTML rendering).
 */
export default function DevotionalView({
  devotional,
  eyebrow,
  dateLabel,
  note,
}: {
  devotional: DevotionalContent;
  /** Short label: "Today", "Most recent devotional", "Devotional". */
  eyebrow: string;
  /** Fully formatted date shown next to the eyebrow. */
  dateLabel: string;
  /** Optional clarifying line, used for the fallback case. */
  note?: string;
}) {
  // The confession follows the devotional's OWN publish_date weekday —
  // never the visitor's clock — so the same entry renders everywhere.
  const confessions = confessionsFor(devotional.publish_date);

  return (
    <article>
      <p className="text-sm font-medium uppercase tracking-wider text-stone-500">
        {eyebrow}
        <span aria-hidden="true"> · </span>
        <time dateTime={devotional.publish_date}>{dateLabel}</time>
      </p>

      {note ? (
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          {note}
        </p>
      ) : null}

      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-stone-900 md:text-4xl">
        {devotional.title}
      </h1>

      <div className="mt-6 border-l-2 border-stone-300 pl-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          {devotional.scripture_reference}
        </p>
        {devotional.scripture_text ? (
          <p className="mt-2 whitespace-pre-wrap font-serif text-lg italic leading-8 text-stone-600">
            {devotional.scripture_text}
          </p>
        ) : null}
      </div>

      <div className="mt-8 whitespace-pre-wrap font-serif text-lg leading-8 text-stone-800 md:text-xl md:leading-9">
        {devotional.body}
      </div>

      {devotional.reflection ? (
        <section className="mt-8 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
            Reflect
          </h2>
          <p className="mt-2 whitespace-pre-wrap font-serif text-lg leading-8 text-stone-700">
            {devotional.reflection}
          </p>
        </section>
      ) : null}

      {devotional.prayer ? (
        <section className="mt-8 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
            Pray
          </h2>
          <p className="mt-2 whitespace-pre-wrap font-serif text-lg leading-8 text-stone-700">
            {devotional.prayer}
          </p>
        </section>
      ) : null}

      {confessions.length > 0 ? (
        <section className="mt-8 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
            Confess
          </h2>
          {confessions.map((text, index) => {
            // "<n>. <title>\n<body>" — the title line gets its own
            // emphasis; everything stays plain text (core rule 6).
            const newline = text.indexOf("\n");
            const title = newline === -1 ? text : text.slice(0, newline);
            const body = newline === -1 ? "" : text.slice(newline + 1);
            return (
              <div
                key={text}
                className={index === 0 ? "mt-2" : "mt-5 border-t border-stone-100 pt-4"}
              >
                <p className="font-serif text-lg font-semibold leading-8 text-stone-800">
                  {title}
                </p>
                <p className="mt-1 whitespace-pre-wrap font-serif text-lg leading-8 text-stone-700">
                  {body}
                </p>
              </div>
            );
          })}
        </section>
      ) : null}
    </article>
  );
}
