import { factory } from "../../lib/factory"

/**
 * GET /health - ヘルスチェック
 */
export const getHealth = factory.createHandlers((c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() })
})
