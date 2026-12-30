import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { z } from "zod";
import { sessions } from "../db/schema";
import {
  createSessionToken,
  passwordMatches,
  sessionExpiry,
  sha256Hex,
} from "../lib/auth";

type AppEnv = {
  Bindings: Env;
  Variables: { sessionHash: string };
};

const SESSION_COOKIE = "session";
const LOGIN_PATH = "/api/admin/login";
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // seconds, matches AGENTS.md
const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const loginSchema = z.object({ password: z.string().min(1) });

export const adminApi = new Hono<AppEnv>();

/**
 * The one middleware that protects every /api/admin/* route except login
 * (AGENTS.md):
 * 1. state-changing requests are rejected when Origin does not match the
 *    site they were sent to (applies to login too — it creates a session);
 * 2. every other route must present a valid, unexpired session cookie.
 * The React route guard is only a convenience — this is the real check.
 */
adminApi.use("*", async (c, next) => {
  if (STATE_CHANGING_METHODS.has(c.req.method)) {
    const origin = c.req.header("origin");
    if (origin !== undefined && origin !== new URL(c.req.url).origin) {
      return c.json({ error: "Origin not allowed" }, 403);
    }
  }

  if (c.req.path === LOGIN_PATH) {
    return next();
  }

  const token = getCookie(c, SESSION_COOKIE);
  if (token === undefined) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const tokenHash = await sha256Hex(token);
  const db = drizzle(c.env.DB);
  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1);

  if (session === undefined) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  if (session.expiresAt <= Math.floor(Date.now() / 1000)) {
    // Lazy cleanup: an expired row is worthless, remove it on sight.
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
    return c.json({ error: "Unauthorized" }, 401);
  }

  c.set("sessionHash", tokenHash);
  return next();
});

// POST /api/admin/login — rate limited by IP (5 per 60s), then the password
// is compared timing-safely against the ADMIN_PASSWORD secret.
adminApi.post("/login", async (c) => {
  const ip = c.req.header("cf-connecting-ip") ?? "local";
  const { success } = await c.env.LOGIN_RATE_LIMITER.limit({ key: ip });
  if (!success) {
    return c.json(
      { error: "Too many login attempts, please try again later" },
      429,
    );
  }

  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "password is required" }, 400);
  }

  const stored = c.env.ADMIN_PASSWORD;
  if (typeof stored !== "string" || stored.length === 0) {
    return c.json({ error: "Login is not configured" }, 503);
  }

  const matches = await passwordMatches(parsed.data.password, stored);
  if (!matches) {
    return c.json({ error: "Incorrect password" }, 401);
  }

  // Store only the hash of the token; the raw token exists solely in the
  // client's cookie.
  const token = createSessionToken();
  const tokenHash = await sha256Hex(token);
  const db = drizzle(c.env.DB);
  await db
    .insert(sessions)
    .values({ tokenHash, expiresAt: sessionExpiry() });

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return c.json({ ok: true });
});

// POST /api/admin/logout — deletes the session row and clears the cookie.
adminApi.post("/logout", async (c) => {
  const tokenHash = c.get("sessionHash");
  const db = drizzle(c.env.DB);
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));

  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

// GET /api/admin/me — what the React route guard consults.
adminApi.get("/me", (c) => c.json({ authenticated: true }));
