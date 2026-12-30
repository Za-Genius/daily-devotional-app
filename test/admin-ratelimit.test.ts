import { describe, expect, it } from "vitest";
import { post } from "./helpers";

// Dedicated IP for this file: rate-limit counters are keyed by client IP,
// so this suite's attempts cannot collide with other test files.
const IP = "198.51.100.20";

function attempt(ip: string) {
  return post(
    "/api/admin/login",
    { password: "definitely-not-the-password" },
    { "cf-connecting-ip": ip },
  );
}

describe("login rate limit (5 per 60 seconds per IP)", () => {
  it("allows five attempts and answers the sixth with 429", async () => {
    for (let attemptNumber = 1; attemptNumber <= 5; attemptNumber += 1) {
      const response = await attempt(IP);
      expect(response.status, `attempt ${attemptNumber}`).toBe(401);
    }

    const blocked = await attempt(IP);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toContain("Too many login attempts");
    expect(blocked.headers.get("set-cookie")).toBeNull();
  });

  it("counts per IP — a different client is unaffected", async () => {
    const response = await attempt("198.51.100.21");
    expect(response.status).toBe(401);
  });
});
