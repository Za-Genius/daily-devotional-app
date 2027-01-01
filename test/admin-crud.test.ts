import { beforeAll, describe, expect, it } from "vitest";
import { call, get, lagosDates, post, seedDevotionals } from "./helpers";
import { TEST_ADMIN_PASSWORD } from "./test-password";

const IP = "198.51.100.40";
const ipHeaders = { "cf-connecting-ip": IP };

const TITLES = {
  yesterday: "YESTERDAY ADMIN TEST",
  today: "TODAY ADMIN TEST",
  tomorrow: "TOMORROW ADMIN TEST",
} as const;

const dates = lagosDates();
let cookie = "";
let createdId = 0;

function authed(headers: Record<string, string> = {}) {
  return { ...ipHeaders, cookie, ...headers };
}

beforeAll(async () => {
  // Seed first: seedDevotionals() resets storage, which would wipe the
  // session we create afterwards.
  await seedDevotionals([
    { publishDate: dates.yesterday, title: TITLES.yesterday },
    { publishDate: dates.today, title: TITLES.today },
    { publishDate: dates.tomorrow, title: TITLES.tomorrow },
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
  if (!cookie.startsWith("session=")) {
    throw new Error("setup login did not set a session cookie");
  }
});

describe("GET /api/admin/devotionals", () => {
  it("lists every row incl. future ones, with server-computed status", async () => {
    const { status, body } = await get("/api/admin/devotionals", {
      headers: authed(),
    });

    expect(status).toBe(200);
    expect(body.today).toBe(dates.today);

    // Newest first: tomorrow, today, yesterday — future rows ARE visible.
    expect(
      body.items.map((item: any) => [
        item.publish_date,
        item.title,
        item.status,
      ]),
    ).toEqual([
      [dates.tomorrow, TITLES.tomorrow, "scheduled"],
      [dates.today, TITLES.today, "today"],
      [dates.yesterday, TITLES.yesterday, "published"],
    ]);
    expect(typeof body.items[0].id).toBe("number");
  });
});

describe("POST /api/admin/devotionals", () => {
  it("creates a devotional and returns it with 201", async () => {
    const { status, body } = await post(
      "/api/admin/devotionals",
      {
        publish_date: "2027-01-15",
        title: "Created by test",
        scripture_reference: "John 3:16",
        scripture_text: "For God so loved the world.",
        body: "A body written by the test.",
        reflection: "A reflection written by the test.",
        prayer: "A prayer.",
      },
      authed(),
    );

    expect(status).toBe(201);
    expect(body.devotional.publish_date).toBe("2027-01-15");
    expect(body.devotional.title).toBe("Created by test");
    expect(body.devotional.reflection).toBe(
      "A reflection written by the test.",
    );
    createdId = body.devotional.id;
  });

  it("409s and names the date when it is already taken", async () => {
    const { status, body } = await post(
      "/api/admin/devotionals",
      {
        publish_date: dates.today,
        title: "Clashing title",
        scripture_reference: "Psalm 23",
        body: "Should never be stored.",
        reflection: "Should never be stored.",
      },
      authed(),
    );

    expect(status).toBe(409);
    expect(body.error).toContain(dates.today);
    expect(body.date).toBe(dates.today);

    // Nothing was stored for that date: the list still has exactly one row
    // for today, with its original title.
    const list = await get("/api/admin/devotionals", { headers: authed() });
    const todays = list.body.items.filter(
      (item: any) => item.publish_date === dates.today,
    );
    expect(todays).toHaveLength(1);
    expect(todays[0].title).toBe(TITLES.today);
  });

  it("400s with field messages when input is invalid", async () => {
    const { status, body } = await post(
      "/api/admin/devotionals",
      {
        publish_date: "15-01-2027",
        title: "   ",
        scripture_reference: "",
        body: "",
      },
      authed(),
    );

    expect(status).toBe(400);
    expect(body.fields.publish_date).toContain("2026-12-30");
    expect(body.fields.title).toBe("Title is required");
    expect(body.fields.scripture_reference).toBe(
      "Scripture reference is required",
    );
    expect(body.fields.body).toBe("Body is required");
    // reflection is required too, alongside the other required fields.
    expect(body.fields.reflection).toBe("Reflection is required");
  });

  it("400s on an impossible calendar date (regex shape but no such day)", async () => {
    // 2026-02-31 matches YYYY-MM-DD but does not exist: storing it would
    // make formatDate() render "March 3, 2026" on the public pages.
    const { status, body } = await post(
      "/api/admin/devotionals",
      {
        publish_date: "2026-02-31",
        title: "February 31st",
        scripture_reference: "John 1:1",
        body: "A body.",
        reflection: "A reflection.",
      },
      authed(),
    );

    expect(status).toBe(400);
    expect(body.fields.publish_date).toBe(
      "Date must be a real calendar date",
    );

    // Nothing was stored for that date.
    const list = await get("/api/admin/devotionals", { headers: authed() });
    expect(
      list.body.items.filter(
        (item: any) => item.publish_date === "2026-02-31",
      ),
    ).toHaveLength(0);
  });
});

describe("GET/PUT/DELETE /api/admin/devotionals/:id", () => {
  it("returns the full row by id", async () => {
    const { status, body } = await get(`/api/admin/devotionals/${createdId}`, {
      headers: authed(),
    });

    expect(status).toBe(200);
    expect(body.devotional).toMatchObject({
      id: createdId,
      publish_date: "2027-01-15",
      title: "Created by test",
      scripture_reference: "John 3:16",
      body: "A body written by the test.",
      reflection: "A reflection written by the test.",
      prayer: "A prayer.",
    });
  });

  it("updates fields, including moving to a free date", async () => {
    const put = await call(`/api/admin/devotionals/${createdId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authed() },
      body: JSON.stringify({
        publish_date: "2027-01-16",
        title: "Updated title",
        scripture_reference: "John 3:16",
        scripture_text: "",
        body: "Updated body.",
        reflection: "Updated reflection.",
        prayer: "",
      }),
    });

    expect(put.status).toBe(200);
    expect(put.body.devotional.title).toBe("Updated title");
    expect(put.body.devotional.publish_date).toBe("2027-01-16");
    expect(put.body.devotional.reflection).toBe("Updated reflection.");
    expect(put.body.devotional.prayer).toBeNull(); // empty optional -> null

    const detail = await get(`/api/admin/devotionals/${createdId}`, {
      headers: authed(),
    });
    expect(detail.body.devotional.body).toBe("Updated body.");
  });

  it("409s when moving onto a date another row owns", async () => {
    const put = await call(`/api/admin/devotionals/${createdId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authed() },
      body: JSON.stringify({
        publish_date: dates.tomorrow,
        title: "Updated title",
        scripture_reference: "John 3:16",
        body: "Updated body.",
        reflection: "Updated reflection.",
      }),
    });

    expect(put.status).toBe(409);
    expect(put.body.error).toContain(dates.tomorrow);

    // The row did not move.
    const detail = await get(`/api/admin/devotionals/${createdId}`, {
      headers: authed(),
    });
    expect(detail.body.devotional.publish_date).toBe("2027-01-16");
  });

  it("404s for unknown or malformed ids on every method", async () => {
    for (const path of [
      "/api/admin/devotionals/999999",
      "/api/admin/devotionals/not-a-number",
    ]) {
      const read = await get(path, { headers: authed() });
      expect(read.status, `GET ${path}`).toBe(404);

      const remove = await call(path, {
        method: "DELETE",
        headers: authed(),
      });
      expect(remove.status, `DELETE ${path}`).toBe(404);
    }
  });

  it("deletes the row and it disappears from the list", async () => {
    const remove = await call(`/api/admin/devotionals/${createdId}`, {
      method: "DELETE",
      headers: authed(),
    });
    expect(remove.status).toBe(200);

    const after = await get(`/api/admin/devotionals/${createdId}`, {
      headers: authed(),
    });
    expect(after.status).toBe(404);

    const list = await get("/api/admin/devotionals", { headers: authed() });
    expect(list.body.items).toHaveLength(3);
    expect(
      list.body.items.some((item: any) => item.id === createdId),
    ).toBe(false);
  });
});
