import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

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
          bindings: { TEST_MIGRATIONS: migrations },
        },
      };
    }),
  ],
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["./test/setup.ts"],
  },
});
