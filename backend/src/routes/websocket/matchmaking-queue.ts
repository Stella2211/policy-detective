import { factory } from "../../lib/factory"

/**
 * GET /ws/matchmaking/queue - MatchmakingQueue WebSocket接続
 */
export const connectMatchmakingQueue = factory.createHandlers(async (c) => {
  // WebSocket接続のチェック
  const upgradeHeader = c.req.header("Upgrade")
  if (!upgradeHeader || upgradeHeader !== "websocket") {
    return c.text("Expected Upgrade: websocket", 426)
  }

  // グローバルなMatchmakingQueue Durable Objectインスタンスを取得
  const id = c.env.MATCHMAKING_QUEUE.idFromName("global")
  const stub = c.env.MATCHMAKING_QUEUE.get(id)

  // Durable Objectにリクエストを転送
  return stub.fetch(c.req.raw)
})
