import { createFactory } from "hono/factory"

type Bindings = Cloudflare.Env

const factory = createFactory<{ Bindings: Bindings }>()

/**
 * GET / - APIルート
 */
export const getRoot = factory.createHandlers((c) => {
  return c.json({
    message: "Policy Detective API",
    version: "1.0.0",
  })
})

/**
 * GET /health - ヘルスチェック
 */
export const getHealth = factory.createHandlers((c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() })
})
