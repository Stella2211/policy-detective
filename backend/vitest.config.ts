import { defineWorkersConfig } from "@cloudflare/vitest-pool-workers/config"
import path from "node:path"

export default defineWorkersConfig({
  resolve: {
    alias: {
      "~": path.resolve(__dirname, "./src"),
      "@": path.resolve(__dirname, "./src/routes"),
    },
  },
  test: {
    pool: "@cloudflare/vitest-pool-workers",
    typecheck: {
      enabled: true,
    },
    poolOptions: {
      workers: {
        wrangler: { configPath: "./wrangler.jsonc" },
      },
    },
  },
})
