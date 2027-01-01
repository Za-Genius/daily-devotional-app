import { beforeAll, describe, expect, it } from "vitest";
import { addDays, get, lagosDates, seedDevotionals } from "./helpers";

const TITLES = {
  yesterday: "YESTERDAY'S DEVOTIONAL",
  today: "TODAY'S DEVOTIONAL",
  tomorrow: "TOMORROW'S DEVOTIONAL MUST NEVER LEAK",
} as const;

const dates = lagosDates();

beforeAll(async () => {
  await seedDevotionals([
    { publishDate: dates.yesterday, title: TITLES.yesterday },
    { publishDate: dates.today, title: TITLES.today },
    { publishDate: dates.tomorrow, title: TITLES.tomorrow },
  ]);
});

describe("GET /api/devotionals/today", () => {
  it("returns today's devotional when one is published", async () => {
    const { status, body } = await get("/api/devotionals/today");

    expect(status).toBe(200);
    expect(body.today).toBe(dates.today);
    expect(body.is_today).toBe(true);
    expect(body.devotional.publish_date).toBe(dates.today);
    expect(body.devotional.title).toBe(TITLES.today);
    expect(body.devotional.body).toBe(`Body for ${TITLES.today}.`);
    expect(body.devotional.reflection).toBe(
      `Reflection for ${TITLES.today}.`,
    );
  });

  it("never returns the future devotional", async () => {
    const { status, text, body } = await get("/api/devotionals/today");

    expect(status).toBe(200);
    expect(text).not.toContain(TITLES.tomorrow);
    expect(body.devotional.publish_date).not.toBe(dates.tomorrow);
    expect(body.devotional.publish_date <= dates.today).toBe(true);
  });
});

describe("GET /api/devotionals/:date", () => {
  it("returns a devotional for a past date", async () => {
    const { status, body } = await get(`/api/devotionals/${dates.yesterday}`);

    expect(status).toBe(200);
    expect(body.devotional.publish_date).toBe(dates.yesterday);
    expect(body.devotional.title).toBe(TITLES.yesterday);
  });

  it("404s for a future date even though the row exists, leaking nothing", async () => {
    const { status, text } = await get(`/api/devotionals/${dates.tomorrow}`);

    expect(status).toBe(404);
    expect(text).not.toContain(TITLES.tomorrow);
    expect(text).not.toContain(dates.tomorrow);
  });

  it("404s for a far-future date", async () => {
    const { status } = await get("/api/devotionals/2099-01-01");
    expect(status).toBe(404);
  });

  it("400s for a malformed date", async () => {
    const { status } = await get("/api/devotionals/not-a-date");
    expect(status).toBe(400);
  });
});

describe("GET /api/devotionals (list)", () => {
  it("lists only past-and-today entries, newest first, with list-only fields", async () => {
    const { status, text, body } = await get("/api/devotionals");

    expect(status).toBe(200);
    expect(body.items.map((item: any) => item.publish_date)).toEqual([
      dates.today,
      dates.yesterday,
    ]);
    expect(body.total).toBe(2);
    expect(body.total_pages).toBe(1);
    expect(text).not.toContain(TITLES.tomorrow);

    for (const item of body.items) {
      expect(Object.keys(item).sort()).toEqual([
        "publish_date",
        "scripture_reference",
        "title",
      ]);
    }
  });

  it("paginates without ever revealing the future entry", async () => {
    const { status, body } = await get("/api/devotionals?page=2");

    expect(status).toBe(200);
    expect(body.items).toEqual([]);
    expect(body.total).toBe(2);
  });

  it("rejects an invalid page", async () => {
    const { status } = await get("/api/devotionals?page=0");
    expect(status).toBe(400);
  });
});

describe("GET /api/devotionals?around=", () => {
  it("reports prev/next around today: prev is yesterday, next is null", async () => {
    const { status, body } = await get(
      `/api/devotionals?around=${dates.today}`,
    );

    expect(status).toBe(200);
    expect(body.around).toBe(dates.today);
    expect(body.prev_date).toBe(dates.yesterday);
    expect(body.next_date).toBeNull();
    expect(body.items.length).toBeGreaterThan(0);
  });

  it("reports next for an older date, never a future one", async () => {
    const { body } = await get(`/api/devotionals?around=${dates.yesterday}`);

    expect(body.prev_date).toBeNull(); // oldest seeded row
    expect(body.next_date).toBe(dates.today);
    expect(body.next_date <= dates.today).toBe(true);
  });

  it("handles a gap date with no devotional of its own", async () => {
    const gapDate = addDays(dates.yesterday, -10);
    const { body } = await get(`/api/devotionals?around=${gapDate}`);

    expect(body.prev_date).toBeNull();
    expect(body.next_date).toBe(dates.yesterday);
  });

  it("404s for a future around date and leaks nothing", async () => {
    const { status, text } = await get(
      `/api/devotionals?around=${dates.tomorrow}`,
    );

    expect(status).toBe(404);
    expect(text).not.toContain(TITLES.tomorrow);
  });

  it("400s for a malformed around date", async () => {
    const { status } = await get("/api/devotionals?around=banana");
    expect(status).toBe(400);
  });
});
