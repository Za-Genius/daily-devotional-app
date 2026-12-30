import type { CloudflareConfig } from "cf/config";
import { bindings, defineConfig } from "cf/config";

import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };
import { D1_DATABASE_ID, D1_DATABASE_NAME } from "./src/config/database.ts";

export default defineConfig({
  worker: {
    "name": "daily-devotional-app",
    "compatibilityDate": "2026-12-17",
    "observability": {
      "enabled": true
    },
    "assets": {
      "notFoundHandling": "single-page-application",
      // /api/* runs the Worker first; everything else is served as static
      // assets (with SPA fallback for unmatched paths).
      runWorkerFirst: ["/api/*"]
    },
    entrypoint,
    env: {
      DB: bindings.d1({ name: D1_DATABASE_NAME, id: D1_DATABASE_ID }),
      APP_TIMEZONE: bindings.text("Africa/Lagos")
    }
  }
} satisfies CloudflareConfig);
