import { beforeAll, describe, expect, it } from "vitest";
import { call, get, lagosDates, post, seedDevotionals } from "./helpers";
import { TEST_ADMIN_PASSWORD } from "./test-password";

// Dedicated IP for this file so login rate-limit counters stay isolated.
const IP = "198.51.100.50";
const ipHeaders = { "cf-connecting-ip": IP };

const dates = lagosDates();
let cookie = "";

function authed(headers: Record<string, string> = {}) {
  return { ...ipHeaders, cookie, ...headers };
}

function entry(overrides: Record<string, unknown> = {}) {
  return {
    publish_date: "2027-03-01",
    title: "Bulk title",
    scripture_reference: "John 1:1",
    scripture_text: "In the beginning...",
    body: "Bulk body.",
    reflection: "Bulk reflection.",
    prayer: "Bulk prayer.",
    ...overrides,
  };
}

/** Titles of every row in the DB, newest first. */
async function allTitles(): Promise<string[]> {
  const list = await get("/api/admin/devotionals", { headers: authed() });
  return list.body.items.map((item: { title: string }) => item.title);
}

beforeAll(async () => {
  await seedDevotionals([
    { publishDate: dates.today, title: "Seed: Today" },
    { publishDate: dates.tomorrow, title: "Seed: Tomorrow" },
  ]);

  const login = await post(
    "/api/admin/login",
    { password: TEST_ADMIN_PASSWORD },
    ipHeaders,
  );
  if (login.status !== 200) {
    throw new Error(`setup login failed: ${login.status} ${login.text}`);
  }
  cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
});

describe("POST /api/admin/devotionals/bulk", () => {
  it("saves every entry of a valid batch with one transaction", async () => {
    const entries = [
      entry({ publish_date: "2027-03-01", title: "Bulk A" }),
      entry({ publish_date: "2027-03-02", title: "Bulk B" }),
      entry({ publish_date: "2027-03-03", title: "Bulk C" }),
    ];

    const { status, body } = await post(
      "/api/admin/devotionals/bulk",
      { entries },
      authed(),
    );

    expect(status).toBe(201);
    expect(body.created).toBe(3);
    expect(body.ids).toHaveLength(3);

    const titles = await allTitles();
    expect(titles).toContain("Bulk A");
    expect(titles).toContain("Bulk B");
    expect(titles).toContain("Bulk C");
  });

  it("saves NOTHING when one entry has an invalid field", async () => {
    const before = await allTitles();

    const entries = [
      entry({ publish_date: "2027-04-01", title: "Will not be saved 1" }),
      // The bad apple: empty title.
      entry({ publish_date: "2027-04-02", title: "   " }),
      entry({ publish_date: "2027-04-03", title: "Will not be saved 3" }),
    ];

    const { status, body } = await post(
      "/api/admin/devotionals/bulk",
      { entries },
      authed(),
    );

    expect(status).toBe(400);
    expect(body.error).toBe("Validation failed");
    // The server names WHICH entry failed and WHY.
    expect(body.entries).toEqual([{ index: 1, fields: { title: "Title is required" } }]);

    // All-or-nothing: the two valid neighbours were not stored either.
    const after = await allTitles();
    expect(after).toEqual(before);
    expect(after).not.toContain("Will not be saved 1");
    expect(after).not.toContain("Will not be saved 3");
  });

  it("saves NOTHING when one entry omits the required reflection", async () => {
    const before = await allTitles();

    const entries = [
      entry({ publish_date: "2027-08-01", title: "Reflect A" }),
      // The bad apple: reflection missing entirely.
      entry({ publish_date: "2027-08-02", title: "Reflect B", reflection: undefined }),
      entry({ publish_date: "2027-08-03", title: "Reflect C" }),
    ];

    const { status, body } = await post(
      "/api/admin/devotionals/bulk",
      { entries },
      authed(),
    );

    expect(status).toBe(400);
    expect(body.error).toBe("Validation failed");
    expect(body.entries).toEqual([
      { index: 1, fields: { reflection: "Reflection is required" } },
    ]);

    // All-or-nothing held: none of the three was stored.
    const after = await allTitles();
    expect(after).toEqual(before);
  });

  it("saves NOTHING when one entry duplicates a date already in the database", async () => {
    const before = await allTitles();

    const entries = [
      entry({ publish_date: "2027-05-01", title: "Dupe neighbour A" }),
      // dates.today already holds "Seed: Today".
      entry({ publish_date: dates.today, title: "Dupe neighbour B" }),
      entry({ publish_date: "2027-05-03", title: "Dupe neighbour C" }),
    ];

    const { status, body } = await post(
      "/api/admin/devotionals/bulk",
      { entries },
      authed(),
    );

    expect(status).toBe(409);
    expect(body.error).toContain(dates.today);
    expect(body.date).toBe(dates.today);
    expect(body.index).toBe(1);

    const after = await allTitles();
    expect(after).toEqual(before);
    expect(after).not.toContain("Dupe neighbour A");
    expect(after).not.toContain("Dupe neighbour C");
    // The pre-existing row is untouched.
    expect(after).toContain("Seed: Today");
  });

  it("saves NOTHING when the batch repeats a date internally", async () => {
    const before = await allTitles();

    const entries = [
      entry({ publish_date: "2027-06-01", title: "Internal A" }),
      entry({ publish_date: "2027-06-02", title: "Internal B" }),
      entry({ publish_date: "2027-06-01", title: "Internal C" }),
    ];

    const { status, body } = await post(
      "/api/admin/devotionals/bulk",
      { entries },
      authed(),
    );

    expect(status).toBe(409);
    expect(body.error).toContain("2027-06-01");
    expect(body.date).toBe("2027-06-01");
    expect(body.index).toBe(2);

    const after = await allTitles();
    expect(after).toEqual(before);
    expect(after).not.toContain("Internal A");
    expect(after).not.toContain("Internal B");
  });

  it("rejects an empty batch and batches beyond 31 entries", async () => {
    const empty = await post(
      "/api/admin/devotionals/bulk",
      { entries: [] },
      authed(),
    );
    expect(empty.status).toBe(400);

    const tooMany = await post(
      "/api/admin/devotionals/bulk",
      {
        entries: Array.from({ length: 32 }, (_, index) =>
          entry({ publish_date: `2027-07-${String((index % 28) + 1).padStart(2, "0")}` }),
        ),
      },
      authed(),
    );
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.error).toContain("31");
  });

  it("requires a session like every other admin route", async () => {
    const response = await call("/api/admin/devotionals/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...ipHeaders },
      body: JSON.stringify({ entries: [entry()] }),
    });
    expect(response.status).toBe(401);
  });
});
