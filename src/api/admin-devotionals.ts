import { Hono } from "hono";
import { and, desc, eq, ne } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { z } from "zod";
import { devotionals } from "../db/schema";
import {
  devotionalSchema,
  fieldErrorsFrom,
  type DevotionalInput,
} from "../lib/devotional-schema";
import { appToday } from "../lib/today";

type AppEnv = {
  Bindings: Env;
};

const idParam = z.coerce.number().int().positive();

/**
 * Admin CRUD for devotionals. Every route here sits behind the one
 * middleware in ./admin.ts (registered first in src/index.ts), so all of
 * them require a valid session and pass the Origin check.
 *
 * Unlike the public API, these handlers see EVERY row — including future
 * ones — because scheduling them is the point of the admin area.
 */
export const adminDevotionalsApi = new Hono<AppEnv>();

function parseId(raw: string): number | null {
  const parsed = idParam.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

function validationError(
  c: { json: (body: unknown, status: number) => Response },
  fields: Record<string, string>,
) {
  return c.json({ error: "Validation failed", fields }, 400);
}

// Both create and update reject a date that another row already uses with
// 409 naming that date (AGENTS.md).
function dateClashError(
  c: { json: (body: unknown, status: number) => Response },
  date: string,
) {
  return c.json(
    { error: `A devotional already exists for ${date}`, date },
    409,
  );
}

function toRow(values: DevotionalInput) {
  return {
    publishDate: values.publish_date,
    title: values.title,
    scriptureReference: values.scripture_reference,
    scriptureText: values.scripture_text || null,
    body: values.body,
    prayer: values.prayer || null,
  };
}

async function readInput(
  c: { req: { json: () => Promise<unknown> } },
): Promise<
  | { values: DevotionalInput }
  | { fields: Record<string, string> }
> {
  const body = await c.req.json().catch(() => null);
  const parsed = devotionalSchema.safeParse(body);
  if (!parsed.success) {
    return { fields: fieldErrorsFrom(parsed.error) };
  }
  return { values: parsed.data };
}

// GET /api/admin/devotionals — every row (future included), newest first,
// with status derived from the SERVER's date in APP_TIMEZONE.
adminDevotionalsApi.get("/", async (c) => {
  const db = drizzle(c.env.DB);
  const today = appToday(new Date(), c.env.APP_TIMEZONE);

  const rows = await db
    .select({
      id: devotionals.id,
      publishDate: devotionals.publishDate,
      title: devotionals.title,
      scriptureReference: devotionals.scriptureReference,
    })
    .from(devotionals)
    .orderBy(desc(devotionals.publishDate));

  return c.json({
    today,
    items: rows.map((row) => ({
      id: row.id,
      publish_date: row.publishDate,
      title: row.title,
      scripture_reference: row.scriptureReference,
      status:
        row.publishDate < today
          ? "published"
          : row.publishDate === today
            ? "today"
            : "scheduled",
    })),
  });
});

// GET /api/admin/devotionals/:id — full row for the edit form.
adminDevotionalsApi.get("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "Not found" }, 404);
  }

  const db = drizzle(c.env.DB);
  const [row] = await db
    .select()
    .from(devotionals)
    .where(eq(devotionals.id, id))
    .limit(1);

  if (row === undefined) {
    return c.json({ error: "Not found" }, 404);
  }

  return c.json({
    devotional: {
      id: row.id,
      publish_date: row.publishDate,
      title: row.title,
      scripture_reference: row.scriptureReference,
      scripture_text: row.scriptureText,
      body: row.body,
      prayer: row.prayer,
    },
  });
});

// POST /api/admin/devotionals — create; 409 names a date already in use.
adminDevotionalsApi.post("/", async (c) => {
  const input = await readInput(c);
  if ("fields" in input) {
    return validationError(c, input.fields);
  }

  const db = drizzle(c.env.DB);
  const [clash] = await db
    .select({ id: devotionals.id })
    .from(devotionals)
    .where(eq(devotionals.publishDate, input.values.publish_date))
    .limit(1);
  if (clash !== undefined) {
    return dateClashError(c, input.values.publish_date);
  }

  const [inserted] = await db
    .insert(devotionals)
    .values(toRow(input.values))
    .returning();

  return c.json(
    { devotional: publicShape(inserted) },
    201,
  );
});

// PUT /api/admin/devotionals/:id — update; a new date clashes only with
// OTHER rows, never with the row being edited.
adminDevotionalsApi.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "Not found" }, 404);
  }

  const input = await readInput(c);
  if ("fields" in input) {
    return validationError(c, input.fields);
  }

  const db = drizzle(c.env.DB);
  const [existing] = await db
    .select({ id: devotionals.id })
    .from(devotionals)
    .where(eq(devotionals.id, id))
    .limit(1);
  if (existing === undefined) {
    return c.json({ error: "Not found" }, 404);
  }

  const [clash] = await db
    .select({ id: devotionals.id })
    .from(devotionals)
    .where(
      and(
        eq(devotionals.publishDate, input.values.publish_date),
        ne(devotionals.id, id),
      ),
    )
    .limit(1);
  if (clash !== undefined) {
    return dateClashError(c, input.values.publish_date);
  }

  const [updated] = await db
    .update(devotionals)
    .set(toRow(input.values))
    .where(eq(devotionals.id, id))
    .returning();

  return c.json({ devotional: publicShape(updated) });
});

// DELETE /api/admin/devotionals/:id
adminDevotionalsApi.delete("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "Not found" }, 404);
  }

  const db = drizzle(c.env.DB);
  const deleted = await db
    .delete(devotionals)
    .where(eq(devotionals.id, id))
    .returning({ id: devotionals.id });

  if (deleted.length === 0) {
    return c.json({ error: "Not found" }, 404);
  }

  return c.json({ ok: true });
});

function publicShape(row: {
  id: number;
  publishDate: string;
  title: string;
  scriptureReference: string;
  scriptureText: string | null;
  body: string;
  prayer: string | null;
}) {
  return {
    id: row.id,
    publish_date: row.publishDate,
    title: row.title,
    scripture_reference: row.scriptureReference,
    scripture_text: row.scriptureText,
    body: row.body,
    prayer: row.prayer,
  };
}
