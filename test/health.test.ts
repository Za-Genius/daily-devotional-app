import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

describe("GET /api/health", () => {
  it("confirms D1 responds, reports migrated tables and the app timezone", async () => {
    const response = await exports.default.fetch(
      "http://example.com/api/health",
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      database: "reachable",
      timezone: "Africa/Lagos",
      tables: ["devotionals", "sessions"],
    });
  });

  it("returns 404 JSON for unknown API routes", async () => {
    const response = await exports.default.fetch(
      "http://example.com/api/does-not-exist",
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
  });
});
