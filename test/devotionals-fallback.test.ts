import { beforeAll, describe, expect, it } from "vitest";
import { get, lagosDates, seedDevotionals } from "./helpers";

const TITLES = {
  yesterday: "YESTERDAY'S DEVOTIONAL",
  tomorrow: "TOMORROW'S DEVOTIONAL MUST NEVER LEAK",
} as const;

const dates = lagosDates();

beforeAll(async () => {
  // No devotional exists for today: only yesterday and a future one.
  await seedDevotionals([
    { publishDate: dates.yesterday, title: TITLES.yesterday },
    { publishDate: dates.tomorrow, title: TITLES.tomorrow },
  ]);
});

describe("GET /api/devotionals/today with no devotional for today", () => {
  it("falls back to the most recent past devotional, labelled with its own date", async () => {
    const { status, body } = await get("/api/devotionals/today");

    expect(status).toBe(200);
    expect(body.today).toBe(dates.today);
    expect(body.is_today).toBe(false);
    expect(body.devotional.publish_date).toBe(dates.yesterday);
    expect(body.devotional.title).toBe(TITLES.yesterday);
  });

  it("still never returns the future devotional", async () => {
    const { text } = await get("/api/devotionals/today");

    expect(text).not.toContain(TITLES.tomorrow);
    expect(text).not.toContain(dates.tomorrow);
  });

  it("the list also skips the future devotional", async () => {
    const { body } = await get("/api/devotionals");

    expect(body.items.map((item: any) => item.publish_date)).toEqual([
      dates.yesterday,
    ]);
  });
});
