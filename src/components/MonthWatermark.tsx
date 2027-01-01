import { monthNumber } from "../lib/format";

/**
 * Decorative two-digit month number clipped into the devotional card's
 * top-right corner, matching the printed devotional.
 *
 * Presentational only: aria-hidden, unclickable, unselectable, and the
 * card's overflow: hidden does the clipping — the number can never cause
 * scrolling. The month comes from the publish_date string (never the
 * visitor's clock), and the card must be `relative isolate` so the
 * watermark's negative z-index keeps it behind all content while staying
 * above the card's own white background.
 */
export default function MonthWatermark({
  publishDate,
}: {
  publishDate: string;
}) {
  const month = monthNumber(publishDate);
  if (month === null) return null;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-0 right-[-0.09em] -z-10 select-none text-[#eef0f5] dark:text-white/5"
      style={{
        // "Inter or similar" — falls back to the system grotesques when
        // Inter is not installed, as the logo does.
        fontFamily: 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif',
        fontWeight: 800,
        letterSpacing: "-0.04em", // tight: the two digits read as one block
        lineHeight: 1,
        // Both digits ≈ 40% of the card's width on desktop (card caps at
        // 688px; two digits ≈ 1.16em, so the 15rem cap ≈ 278px ≈ 40%).
        // The 11rem floor keeps it legible on phones (375px → 176px;
        // the card's overflow: hidden clips it, so nothing scrolls).
        fontSize: "clamp(11rem, 32vw, 15rem)",
        // Pushed down from the top edge by 32% of the digit height; the
        // right side runs 0.09em past the card's edge and is clipped.
        transform: "translateY(32%)",
      }}
    >
      {month}
    </span>
  );
}
