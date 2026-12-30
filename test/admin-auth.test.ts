import { describe, expect, it } from "vitest";
import { get, post } from "./helpers";
import { TEST_ADMIN_PASSWORD } from "./test-password";

// A dedicated IP per test file so rate-limit counters can never collide
// between files (counters are keyed by client IP).
const IP = "198.51.100.10";
const ipHeaders = { "cf-connecting-ip": IP };

function login(password: string, headers: Record<string, string> = {}) {
  return post(
    "/api/admin/login",
    { password },
    { ...ipHeaders, ...headers },
  );
}

describe("admin API protection", () => {
  it("returns 401 for every admin route except login without a session", async () => {
    const routes: Array<[string, string]> = [
      ["POST", "/api/admin/logout"],
      ["GET", "/api/admin/me"],
      ["GET", "/api/admin/devotionals"],
      ["GET", "/api/admin/devotionals/1"],
      ["POST", "/api/admin/devotionals"],
      ["POST", "/api/admin/devotionals/bulk"],
      ["PUT", "/api/admin/devotionals/1"],
      ["DELETE", "/api/admin/devotionals/1"],
    ];

    for (const [method, path] of routes) {
      const response = await get(path, { method, headers: ipHeaders });
      expect(response.status, `${method} ${path}`).toBe(401);
      expect(response.body, `${method} ${path}`).toEqual({
        error: "Unauthorized",
      });
    }
  });

  it("rejects a state-changing request whose Origin does not match", async () => {
    const response = await login(TEST_ADMIN_PASSWORD, {
      origin: "https://evil.example",
    });

    expect(response.status).toBe(403);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects a wrong password without issuing a cookie", async () => {
    const response = await login("not-the-password");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Incorrect password" });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("requires a password field", async () => {
    const response = await post("/api/admin/login", {}, ipHeaders);
    expect(response.status).toBe(400);
  });

  it("logs in with a hardened cookie, gates /me, and logs out", async () => {
    const loginResponse = await login(TEST_ADMIN_PASSWORD, {
      origin: "http://example.com",
    });
    expect(loginResponse.status).toBe(200);

    const setCookie = loginResponse.headers.get("set-cookie") ?? "";
    const cookie = setCookie.split(";")[0];
    expect(cookie).toMatch(/^session=[0-9a-f]{64}$/);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Strict");
    expect(setCookie).toContain("Path=/");

    // With the cookie: /me is allowed.
    const meResponse = await get("/api/admin/me", {
      headers: { ...ipHeaders, cookie },
    });
    expect(meResponse.status).toBe(200);
    expect(meResponse.body).toEqual({ authenticated: true });

    // Logout deletes the session and clears the cookie.
    const logoutResponse = await post(
      "/api/admin/logout",
      undefined,
      { ...ipHeaders, cookie, origin: "http://example.com" },
    );
    expect(logoutResponse.status).toBe(200);

    // The same cookie is now dead.
    const afterLogout = await get("/api/admin/me", {
      headers: { ...ipHeaders, cookie },
    });
    expect(afterLogout.status).toBe(401);
  });
});
