/**
 * The seven Confess declarations — one per weekday — plus the single date
 * that shows all of them.
 *
 * This file is the ONLY place the texts live. The public view picks an
 * entry from the devotional's own publish_date (never the visitor's
 * clock), so a given devotional shows the same declaration forever, in
 * every timezone.
 */

/**
 * Index = weekday of publish_date, 0 = Sunday … 6 = Saturday — the same
 * numbering getUTCDay() returns. Each text is "<n>. <title>\n<body>", so
 * entry 1 belongs to Sunday and entry 7 to Saturday.
 */
export const CONFESSIONS = [
  "1. We have faith in God.\nWithout faith it is impossible to please Him, so we believe that He is, and that He rewards those who diligently seek Him. This is our year of faith. (Mark 11:22; Hebrews 11:6)",
  "2. The Word builds our faith.\nFaith comes to us by hearing the Word of God. We feed on the Word daily; it is a lamp to our feet and a light to our path. Our faith grows stronger every day. (Romans 10:17; Psalm 119:105)",
  "3. We speak by faith.\nWe have the spirit of faith: we believe, therefore we speak. We call those things that are not as though they were. Our words agree with God's Word. (2 Corinthians 4:13; Romans 4:17; Mark 11:23)",
  "4. We walk by faith, not by sight.\nCircumstances do not move us; God's promises do. What we see is temporary; what God has said is eternal. (2 Corinthians 5:7; 4:18)",
  "5. Our faith works.\nOur faith is alive and active. We obey God promptly, we step out when He speaks, and our faith is seen in our actions. (James 2:17-18; Hebrews 11:8)",
  "6. Our faith overcomes.\nWe are born of God, and our faith overcomes the world. In every trial our faith is refined like gold. We will not be put to shame. (1 John 5:4; 1 Peter 1:7; Romans 10:11)",
  "7. We will finish in faith.\nJesus is the author and finisher of our faith. He who began a good work in us will complete it. We will fight the good fight, finish our course and keep the faith in 2027. Amen. (Hebrews 12:2; Philippians 1:6; 2 Timothy 4:7)",
] as const;

/** On this publish_date only, the section shows all seven declarations. */
export const ALL_CONFESSIONS_DATE = "2027-12-26";

/**
 * The weekday (0 = Sunday … 6 = Saturday) of a YYYY-MM-DD string, computed
 * from the date itself in UTC — no clock, no visitor timezone. Returns
 * null for anything that is not a real calendar date (2027-02-31 matches
 * the shape but Date would silently normalize it to March).
 */
function weekdayIndex(publishDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(publishDate)) return null;
  const date = new Date(`${publishDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== publishDate) return null;
  return date.getUTCDay();
}

/**
 * The declarations to render for a devotional's date: exactly one for its
 * weekday, all seven in order on 2027-12-26, or none when the date is
 * unusable (an invalid preview draft).
 */
export function confessionsFor(publishDate: string): string[] {
  if (publishDate === ALL_CONFESSIONS_DATE) return [...CONFESSIONS];
  const weekday = weekdayIndex(publishDate);
  return weekday === null ? [] : [CONFESSIONS[weekday]];
}
