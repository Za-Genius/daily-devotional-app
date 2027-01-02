import { useEffect } from "react";
import type { Devotional } from "../lib/api-types";
import { confessionsFor } from "../lib/confessions";
import { PARTNER } from "../lib/partner";
import MonthWatermark from "./MonthWatermark";
import { usePartner } from "../lib/partner-context";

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
  isToday = false,
}: {
  devotional: DevotionalContent;
  /** Short label: "Today", "Most recent devotional", "Devotional". */
  eyebrow: string;
  /** Fully formatted date shown next to the eyebrow. */
  dateLabel: string;
  /** Optional clarifying line, used for the fallback case. */
  note?: string;
  /** True when this IS the server's devotional for today — it decides
   *  whether the partner modal offers to share "today's" devotional or
   *  "this" one. Defaults to false, never the visitor's clock. */
  isToday?: boolean;
}) {
  // The confession follows the devotional's OWN publish_date weekday —
  // never the visitor's clock — so the same entry renders everywhere.
  const confessions = confessionsFor(devotional.publish_date);

  const { enabled, openPartner, registerShare } = usePartner();

  // Tell the shared partner modal which devotional is on screen, so the
  // header's Partner button can share it too; dropped on unmount.
  useEffect(() => {
    registerShare({
      title: devotional.title,
      date: devotional.publish_date,
      isToday,
    });
    return () => registerShare(null);
  }, [registerShare, devotional.title, devotional.publish_date, isToday]);

  return (
    // The devotional card: white like the printed page. `isolate` +
    // `overflow-hidden` make it the clipping, stacking context the month
    // watermark needs (see MonthWatermark).
    <article className="relative isolate overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 md:p-8">
      <MonthWatermark publishDate={devotional.publish_date} />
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

      <div className="mt-8 whitespace-pre-wrap text-justify font-serif text-lg leading-8 text-stone-800 md:text-xl md:leading-9">
        {devotional.body}
      </div>

      {devotional.reflection ? (
        // Transparent background: the month watermark must show through
        // (it sits behind every section, ring and divider included).
        <section className="mt-8 rounded-2xl p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
            Reflect
          </h2>
          <p className="mt-2 whitespace-pre-wrap font-serif text-lg leading-8 text-stone-700">
            {devotional.reflection}
          </p>
        </section>
      ) : null}

      {devotional.prayer ? (
        <section className="mt-8 rounded-2xl p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
            Pray
          </h2>
          <p className="mt-2 whitespace-pre-wrap font-serif text-lg leading-8 text-stone-700">
            {devotional.prayer}
          </p>
        </section>
      ) : null}

      {confessions.length > 0 ? (
        <section className="mt-8 rounded-2xl p-5 ring-1 ring-stone-200">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
            Confess
          </h2>
          {confessions.map((text, index) => {
            // "<n>. <title>" — only the title line is shown, as printed;
            // everything stays plain text (core rule 6).
            const newline = text.indexOf("\n");
            const title = newline === -1 ? text : text.slice(0, newline);
            return (
              <div
                key={text}
                className={index === 0 ? "mt-2" : "mt-5 border-t border-stone-100 pt-4"}
              >
                <p className="font-serif text-lg font-semibold leading-8 text-stone-800">
                  {title}
                </p>
              </div>
            );
          })}
        </section>
      ) : null}

      {/* The Partner block closes the card. `relative` plus the
          watermark's negative z-index keep it above the month number,
          and `enabled` is false on admin pages (preview included), so
          neither trigger ever shows there. */}
      {enabled ? (
        <div className="relative mt-8 rounded-2xl border border-stone-200 bg-[#f2c230]/10 p-5">
          <p className="text-base font-medium text-[#14243b]">
            {PARTNER.blockLine}
          </p>
          <button
            type="button"
            onClick={(event) => openPartner(event.currentTarget)}
            aria-haspopup="dialog"
            aria-controls="partner-dialog"
            className="mt-4 w-full rounded-xl bg-[#f2c230] px-5 py-3 font-semibold text-[#14243b] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14243b]"
          >
            {PARTNER.blockButton}
          </button>
        </div>
      ) : null}
    </article>
  );
}
