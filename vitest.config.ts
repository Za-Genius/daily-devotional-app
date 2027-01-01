import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";
import { TEST_ADMIN_PASSWORD } from "./test/test-password.ts";

export default defineConfig({
  plugins: [
    cloudflareTest(async () => {
      // Read the Drizzle migrations here (Node.js) so the setup file can
      // apply them to the test D1 database before each test file.
      const migrations = await readD1Migrations(
        path.join(import.meta.dirname, "drizzle"),
      );

      return {
        config: true,
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            // Deterministic admin password for tests, independent of
            // .dev.vars (which is gitignored).
            ADMIN_PASSWORD: TEST_ADMIN_PASSWORD,
          },
        },
      };
    }),
  ],
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
