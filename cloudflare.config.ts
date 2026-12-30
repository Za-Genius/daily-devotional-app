import type { CloudflareConfig } from "cf/config";
import { bindings, defineConfig } from "cf/config";

import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

const databaseId = "c291d30d-a51e-466c-a05e-d31ff32f0969";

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
      DB: bindings.d1({ name: "devotional-db", id: databaseId }),
      APP_TIMEZONE: bindings.text("Africa/Lagos")
    }
  }
} satisfies CloudflareConfig);
