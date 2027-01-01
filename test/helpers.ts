import { exports, env } from "cloudflare:workers";
import { applyD1Migrations, reset } from "cloudflare:test";
import { drizzle } from "drizzle-orm/d1";
import { devotionals } from "../src/db/schema";
import { appToday } from "../src/lib/today";

type Migrations = Parameters<typeof applyD1Migrations>[1];

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The three consecutive dates a test suite needs, in Africa/Lagos. */
export function lagosDates(now = new Date()) {
  const today = appToday(now);
  return {
    today,
    yesterday: addDays(today, -1),
    tomorrow: addDays(today, 1),
  };
}

/**
 * Reset storage, re-apply the Drizzle migrations, and insert devotional rows,
 * so every test file starts from a known state.
 */
export async function seedDevotionals(
  rows: Array<{ publishDate: string; title: string }>,
): Promise<void> {
  await reset();

  const migrations = (env as unknown as { TEST_MIGRATIONS: Migrations })
    .TEST_MIGRATIONS;
  await applyD1Migrations(env.DB, migrations);

  if (rows.length === 0) {
    return;
  }

  const db = drizzle(env.DB);
  await db.insert(devotionals).values(
    rows.map((row) => ({
      publishDate: row.publishDate,
      title: row.title,
      scriptureReference: `Scripture for ${row.title}`,
      scriptureText: "For God so loved the world, that he gave his only Son.",
      body: `Body for ${row.title}.`,
      reflection: `Reflection for ${row.title}.`,
      prayer: `Prayer for ${row.title}.`,
    })),
  );
}

/** Fetch a path through the real Worker with any method/headers. */
export async function call(path: string, init?: RequestInit) {
  const response = await exports.default.fetch(
    `http://example.com${path}`,
    init,
  );
  const text = await response.text();
  return {
    status: response.status,
    text,
    body: JSON.parse(text) as Record<string, any>,
    headers: response.headers,
  };
}

/** Fetch a path through the real Worker and return status, raw text and JSON. */
export async function get(path: string, init?: RequestInit) {
  return call(path, init);
}

/** POST JSON through the real Worker; returns the same shape as get(). */
export async function post(
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
) {
  return get(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
