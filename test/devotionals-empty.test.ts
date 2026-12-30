import { beforeAll, describe, expect, it } from "vitest";
import { get, lagosDates, seedDevotionals } from "./helpers";

const TOMORROW_TITLE = "TOMORROW'S DEVOTIONAL MUST NEVER LEAK";

const dates = lagosDates();

beforeAll(async () => {
  // The only row in the database is in the future.
  await seedDevotionals([
    { publishDate: dates.tomorrow, title: TOMORROW_TITLE },
  ]);
});

describe("when only a future devotional exists", () => {
  it("GET /api/devotionals/today 404s and leaks nothing", async () => {
    const { status, text } = await get("/api/devotionals/today");

    expect(status).toBe(404);
    expect(text).not.toContain(TOMORROW_TITLE);
    expect(text).not.toContain(dates.tomorrow);
  });

  it("GET /api/devotionals lists nothing", async () => {
    const { status, text, body } = await get("/api/devotionals");

    expect(status).toBe(200);
    expect(body.items).toEqual([]);
    expect(body.total).toBe(0);
    expect(text).not.toContain(TOMORROW_TITLE);
  });

  it("GET /api/devotionals/:tomorrow 404s", async () => {
    const { status, text } = await get(`/api/devotionals/${dates.tomorrow}`);

    expect(status).toBe(404);
    expect(text).not.toContain(TOMORROW_TITLE);
  });
});
