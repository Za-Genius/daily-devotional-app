import { monthNumber } from "../lib/format";

/**
 * Decorative two-digit month number clipped into the devotional card's
 * bottom-right corner, matching the printed devotional.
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
      className="pointer-events-none absolute bottom-0 right-[-0.06em] -z-10 select-none text-[#eef0f5] dark:text-white/5"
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
        // A quarter of the digit height runs past the card's bottom edge:
        // the baseline sits ≈0.15em above the line box's bottom, so
        // shifting the box down 32% of its height puts ≈25% of the glyph
        // height below the edge.
        transform: "translateY(32%)",
      }}
    >
      {month}
    </span>
  );
}
