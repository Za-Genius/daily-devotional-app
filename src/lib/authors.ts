/**
 * The people the About page introduces — one entry per author, so a
 * second author is just another object in AUTHORS. Everything the page
 * renders comes from here: the page never invents copy. A missing
 * photo falls back to the name's initials, a missing bio leaves the
 * paragraphs out entirely.
 */

export interface Author {
  name: string;
  role: string;
  /** Portrait URL; without it the card shows initials in a navy circle. */
  photo?: string;
  /** Biographical paragraphs, in the order they are read. */
  bio: string[];
  /** Full Instagram profile URL. */
  instagram?: string;
  /** Plain address, rendered as a mailto: link. */
  email?: string;
}

export const AUTHORS: Author[] = [
  {
    name: "Tolulope Akinpelumi Ige",
    role: "Senior Pastor, Grace Family Global Church",
    bio: [
      "Tolulope Akinpelumi Ige is a pastor, architect, and author devoted to spreading the grace of God and equipping a generation of impactful leaders. Ordained in 2019 by his spiritual father, the late Pastor Taiwo Odukoya, he led TFOLC Grace Family for five years before becoming Senior Pastor of Grace Family Global Church in July 2024.",
      "He is the author of the daily devotional Insights for Living, as well as Living in the Goodness of God and The Priority, Process, and Product of Parenting.",
      "He is also Lead Partner of ALD Studios, bringing two decades of experience in architecture and building, with more than 250 buildings designed and delivered.",
      "He is married to Olufunke Ige, a pastor, life coach, relationships architect, and chartered arbitrator. Together they provide spiritual leadership and mentorship to many across the globe, and they are blessed with three children.",
    ],
    instagram: "https://instagram.com/tolulope.akinpelumi.ige",
    email: "igetolulope@gmail.com",
  },
];

/** The page heading: singular for one author, plural for more. */
export function aboutHeading(count: number = AUTHORS.length): string {
  return count > 1 ? "About the Authors" : "About the Author";
}

/** The name's initials, e.g. "Tolulope Akinpelumi Ige" → "TI". */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return (first + last).toUpperCase();
}

/** The @handle shown for an Instagram profile URL. */
export function instagramHandle(url: string): string {
  const slug = url
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean)
    .pop();
  return slug ? `@${slug}` : url;
}
