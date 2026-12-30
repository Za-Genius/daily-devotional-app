import { Hono } from "hono";
import { devotionalsApi } from "./api/devotionals";
import { adminApi } from "./api/admin";

type AppEnv = {
  Bindings: Env;
};

const app = new Hono<AppEnv>();

app.get("/api/health", async (c) => {
  try {
    const ping = await c.env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    if (ping?.ok !== 1) {
      return c.json({ status: "error", database: "no response" }, 503);
    }

    const tables = await c.env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('devotionals', 'sessions') ORDER BY name",
    )
      .all<{ name: string }>()
      .then((result) => result.results.map((row) => row.name));

    return c.json({
      status: "ok",
      database: "reachable",
      timezone: c.env.APP_TIMEZONE,
      tables,
    });
  } catch (error) {
    return c.json(
      { status: "error", database: "unreachable", message: String(error) },
      503,
    );
  }
});

app.route("/api/devotionals", devotionalsApi);

app.route("/api/admin", adminApi);

app.notFound((c) => c.json({ error: "Not found" }, 404));

export default app;
