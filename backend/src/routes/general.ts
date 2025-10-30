import type { Context } from "hono"

type Bindings = CloudflareBindings

/**
 * GET / - APIルート
 */
export const getRoot = (c: Context<{ Bindings: Bindings }>) => {
  return c.json({
    message: "Policy Detective API",
    version: "1.0.0",
  })
}

/**
 * GET /health - ヘルスチェック
 */
export const getHealth = (c: Context<{ Bindings: Bindings }>) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() })
}
