import { and, asc, count, desc, eq, gt, lt, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { z } from "zod";
import { devotionals } from "../db/schema";
import { appToday } from "../lib/today";

type AppEnv = {
  Bindings: Env;
};

const PAGE_SIZE = 10;

const dateParam = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const pageQuery = z.coerce.number().int().min(1);

// Columns a public response may expose. The list endpoint returns only the
// three listColumns (AGENTS.md public API), never body or prayer.
const devotionalColumns = {
  id: devotionals.id,
  publish_date: devotionals.publishDate,
  title: devotionals.title,
  scripture_reference: devotionals.scriptureReference,
  scripture_text: devotionals.scriptureText,
  body: devotionals.body,
  reflection: devotionals.reflection,
  prayer: devotionals.prayer,
};

const listColumns = {
  publish_date: devotionals.publishDate,
  title: devotionals.title,
  scripture_reference: devotionals.scriptureReference,
};

export const devotionalsApi = new Hono<AppEnv>();

// GET /api/devotionals/today — today's devotional in Africa/Lagos, or the
// most recent past one clearly labelled with its own date (core rule 5).
devotionalsApi.get("/today", async (c) => {
  const db = drizzle(c.env.DB);
  const today = appToday(new Date(), c.env.APP_TIMEZONE);

  const [published] = await db
    .select(devotionalColumns)
    .from(devotionals)
    .where(eq(devotionals.publishDate, today))
    .limit(1);

  if (published) {
    return c.json({ today, is_today: true, devotional: published });
  }

  const [latest] = await db
    .select(devotionalColumns)
    .from(devotionals)
    .where(lt(devotionals.publishDate, today))
    .orderBy(desc(devotionals.publishDate))
    .limit(1);

  if (!latest) {
    return c.json({ error: "No devotional has been published yet" }, 404);
  }

  return c.json({ today, is_today: false, devotional: latest });
});

// GET /api/devotionals/:date — 404 if missing or in the future. Future
// devotionals must never be revealed, including their title (core rule 4).
devotionalsApi.get("/:date", async (c) => {
  const parsed = dateParam.safeParse(c.req.param("date"));
  if (!parsed.success) {
    return c.json({ error: "date must be a YYYY-MM-DD string" }, 400);
  }

  const today = appToday(new Date(), c.env.APP_TIMEZONE);
  if (parsed.data > today) {
    return c.json({ error: "Not found" }, 404);
  }

  const db = drizzle(c.env.DB);
  const [found] = await db
    .select(devotionalColumns)
    .from(devotionals)
    .where(eq(devotionals.publishDate, parsed.data))
    .limit(1);

  if (!found) {
    return c.json({ error: "Not found" }, 404);
  }

  return c.json({ devotional: found });
});

// GET /api/devotionals?page=&around= — past-and-today entries only, newest
// first. With around=DATE it also reports the nearest older/newer published
// dates (never in the future) for prev/next navigation.
devotionalsApi.get("/", async (c) => {
  const parsedPage = pageQuery.safeParse(c.req.query("page") ?? "1");
  if (!parsedPage.success) {
    return c.json({ error: "page must be a positive integer" }, 400);
  }
  const page = parsedPage.data;

  const today = appToday(new Date(), c.env.APP_TIMEZONE);

  const aroundRaw = c.req.query("around");
  let around: string | undefined;
  if (aroundRaw !== undefined) {
    const parsedAround = dateParam.safeParse(aroundRaw);
    if (!parsedAround.success) {
      return c.json({ error: "around must be a YYYY-MM-DD string" }, 400);
    }
    if (parsedAround.data > today) {
      return c.json({ error: "Not found" }, 404);
    }
    around = parsedAround.data;
  }

  const published = lte(devotionals.publishDate, today);
  const db = drizzle(c.env.DB);

  const items = await db
    .select(listColumns)
    .from(devotionals)
    .where(published)
    .orderBy(desc(devotionals.publishDate))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const [totalRow] = await db
    .select({ value: count() })
    .from(devotionals)
    .where(published);

  const total = totalRow.value;

  let prev_date: string | null = null;
  let next_date: string | null = null;

  if (around !== undefined) {
    // Both queries are capped at publish_date <= today, so a neighbour can
    // never be a future devotional (core rule 4), whatever the around date.
    const [prev] = await db
      .select({ date: devotionals.publishDate })
      .from(devotionals)
      .where(and(lt(devotionals.publishDate, around), published))
      .orderBy(desc(devotionals.publishDate))
      .limit(1);
    const [next] = await db
      .select({ date: devotionals.publishDate })
      .from(devotionals)
      .where(and(gt(devotionals.publishDate, around), published))
      .orderBy(asc(devotionals.publishDate))
      .limit(1);

    prev_date = prev?.date ?? null;
    next_date = next?.date ?? null;
  }

  return c.json({
    page,
    page_size: PAGE_SIZE,
    total,
    total_pages: Math.ceil(total / PAGE_SIZE),
    items,
    ...(around !== undefined && { around, prev_date, next_date }),
  });
});
