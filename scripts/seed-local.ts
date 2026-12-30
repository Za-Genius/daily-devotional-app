/**
 * Seeds the LOCAL D1 database with devotionals for yesterday, today and
 * tomorrow (Africa/Lagos dates, computed with the same appToday() function
 * the API uses).
 *
 * Runs `cf d1 raw ... --local` only — it can never touch the remote database.
 * Re-run any time with: npm run db:seed
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { D1_DATABASE_ID } from "../src/config/database.ts";
import { appToday } from "../src/lib/today.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cfBin = path.join(root, "node_modules", ".bin", "cf");

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function sqlLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

const today = appToday(new Date());

const rows = [
  {
    publishDate: addDays(today, -1),
    title: "Seed: Yesterday",
    scriptureReference: "Psalm 46:1",
    scriptureText:
      "God is our refuge and strength, a very present help in trouble.",
    body: "Yesterday's seeded devotional. Re-run `npm run db:seed` to refresh the relative dates.",
    prayer: "Lord, thank you that you are our refuge. Amen.",
  },
  {
    publishDate: today,
    title: "Seed: Today",
    scriptureReference: "Philippians 4:6-7",
    scriptureText:
      "Do not be anxious about anything, but in every situation, by prayer and petition, present your requests to God.",
    body: "Today's seeded devotional. This is the entry `/api/devotionals/today` should return while it exists.",
    prayer: "Father, help me to bring every worry to you in prayer. Amen.",
  },
  {
    publishDate: addDays(today, 1),
    title: "Seed: Tomorrow",
    scriptureReference: "Jeremiah 29:11",
    scriptureText:
      "For I know the plans I have for you, declares the Lord, plans for welfare and not for evil, to give you a future and a hope.",
    body: "Tomorrow's seeded devotional. It exists only in the local database and must never be served by any public endpoint.",
    prayer: "Lord, I trust your plans for my future. Amen.",
  },
];

const sql = rows
  .map(
    (row) => `INSERT INTO devotionals (publish_date, title, scripture_reference, scripture_text, body, prayer)
VALUES (${[
      row.publishDate,
      row.title,
      row.scriptureReference,
      row.scriptureText,
      row.body,
      row.prayer,
    ]
      .map(sqlLiteral)
      .join(", ")})
ON CONFLICT(publish_date) DO UPDATE SET
  title = excluded.title,
  scripture_reference = excluded.scripture_reference,
  scripture_text = excluded.scripture_text,
  body = excluded.body,
  prayer = excluded.prayer,
  updated_at = datetime('now');`,
  )
  .join("\n");

const result = spawnSync(
  cfBin,
  ["d1", "raw", D1_DATABASE_ID, "--local", "--sql", sql],
  { cwd: root, stdio: "inherit" },
);

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log(
  `Seeded local devotionals for: ${rows.map((row) => row.publishDate).join(", ")}`,
);
