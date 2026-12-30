import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { describe, expect, it } from "vitest";
import { sessions } from "../src/db/schema";
import { sha256Hex } from "../src/lib/auth";
import { get } from "./helpers";

const cookieHeaders = (token: string) => ({
  "cf-connecting-ip": "198.51.100.30",
  cookie: `session=${token}`,
});

describe("session validation", () => {
  it("rejects an expired session and removes the row", async () => {
    const token = `expired-${"x".repeat(57)}`;
    const tokenHash = await sha256Hex(token);
    const db = drizzle(env.DB);

    // A session that expired a minute ago.
    await db.insert(sessions).values({
      tokenHash,
      expiresAt: Math.floor(Date.now() / 1000) - 60,
    });

    const response = await get("/api/admin/me", {
      headers: cookieHeaders(token),
    });
    expect(response.status).toBe(401);

    // The middleware cleans up expired rows on sight.
    const rows = await db
      .select()
      .from(sessions)
      .where(eq(sessions.tokenHash, tokenHash));
    expect(rows).toHaveLength(0);
  });

  it("rejects an unknown but well-formed token", async () => {
    const response = await get("/api/admin/me", {
      headers: cookieHeaders("0".repeat(64)),
    });
    expect(response.status).toBe(401);
  });

  it("accepts a session that has not expired", async () => {
    const token = `valid-${"y".repeat(59)}`;
    const tokenHash = await sha256Hex(token);
    const db = drizzle(env.DB);

    await db.insert(sessions).values({
      tokenHash,
      expiresAt: Math.floor(Date.now() / 1000) + 600,
    });

    const response = await get("/api/admin/me", {
      headers: cookieHeaders(token),
    });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ authenticated: true });
  });
});
