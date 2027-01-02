import { defineConfig } from "vitest/config";

/**
 * UI (DOM) tests — clicking, focus, clipboard — which cannot run in the
 * Cloudflare Workers runtime (it has no window, document or dialog).
 * They run in their own config with happy-dom: no workers bindings and
 * no D1 setup file, so `npm test` runs this config after the main one.
 */
export default defineConfig({
  test: {
    environment: "happy-dom",
    environmentOptions: {
      // A real origin, so window.location.origin (used to build the
      // devotional's permanent share URL) is not null.
      "happy-dom": {
        url: "https://daily-devotional-app.da-plug.workers.dev",
      },
    },
    include: ["test/ui/**/*.test.{ts,tsx}"],
  },
});
