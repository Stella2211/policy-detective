import { factory } from "../../lib/factory"

/**
 * GET /ws/:roomId - GameRoom WebSocket接続
 */
export const connectGameRoom = factory.createHandlers(async (c) => {
  // WebSocket接続のチェック
  const upgradeHeader = c.req.header("Upgrade")
  if (!upgradeHeader || upgradeHeader !== "websocket") {
    return c.text("Expected Upgrade: websocket", 426)
  }

  // ルームIDを取得
  const roomId = c.req.param("roomId")
  if (!roomId) {
    return c.text("Room ID is required", 400)
  }

  // Durable Objectのインスタンスを取得（ルームIDごとに異なるインスタンス）
  const id = c.env.GAME_ROOM.idFromName(roomId)
  const stub = c.env.GAME_ROOM.get(id)

  // Durable Objectにリクエストを転送
  return stub.fetch(c.req.raw)
})
