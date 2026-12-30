import { env } from "cloudflare:workers";
import { applyD1Migrations } from "cloudflare:test";

type Migrations = Parameters<typeof applyD1Migrations>[1];

// TEST_MIGRATIONS is a test-only binding declared in vitest.config.ts; it
// holds the Drizzle migration files read on the Node.js side.
const migrations = (env as unknown as { TEST_MIGRATIONS: Migrations })
  .TEST_MIGRATIONS;

await applyD1Migrations(env.DB, migrations);
