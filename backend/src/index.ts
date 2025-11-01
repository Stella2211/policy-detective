import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import {
  createLog,
  getAdminGameDetail,
  getAdminGames,
  getLogs,
  getStats,
} from "./routes/admin"
import { cleanupAuthCodes, requestAuthCode, verifyAuthCode, verifyToken } from "./routes/auth"
import { createCard, deleteCard, getCards, updateCard } from "./routes/cards"
import {
  createGame,
  getGame,
  getGameQuestions,
  getGames,
  updateGame,
} from "./routes/games"
import { getHealth, getRoot } from "./routes/general"
import {
  createRoom,
  deleteRoom,
  getRoom,
  getRooms,
  joinRoom,
} from "./routes/rooms"
import { adminAuth } from "./middleware/adminAuth"

type Bindings = CloudflareBindings

// GameRoom Durable Objectをエクスポート
export { GameRoom } from "./durable-objects/GameRoom"

const app = new Hono<{ Bindings: Bindings }>()

// グローバルミドルウェア
app.use("*", logger())
app.use("*", cors())

// 管理者エンドポイント用の認証ミドルウェア
app.use("/admin/*", adminAuth)

const routes = app
  .get("/", getRoot)
  .get("/health", getHealth)
  .get("/cards", getCards)
  .get("/rooms", getRooms)
  .post("/rooms", createRoom)
  .get("/rooms/:id", getRoom)
  .post("/rooms/:id/join", joinRoom)
  .delete("/rooms/:id", deleteRoom)
  .get("/games", getGames)
  .post("/games", createGame)
  .get("/games/:id", getGame)
  .put("/games/:id", updateGame)
  .get("/games/:id/questions", getGameQuestions)
  .post("/admin/auth/request-code", requestAuthCode)
  .post("/admin/auth/verify-code", verifyAuthCode)
  .post("/admin/auth/verify-token", verifyToken)
  .post("/admin/auth/cleanup-codes", cleanupAuthCodes)
  .get("/admin/stats", getStats)
  .get("/admin/logs", getLogs)
  .post("/admin/logs", createLog)
  .get("/admin/games", getAdminGames)
  .get("/admin/games/:id", getAdminGameDetail)
  .post("/admin/cards", createCard)
  .put("/admin/cards/:id", updateCard)
  .delete("/admin/cards/:id", deleteCard)
  .get("/ws/:roomId", async (c) => {
    // WebSocket接続のチェック
    const upgradeHeader = c.req.header("Upgrade")
    if (!upgradeHeader || upgradeHeader !== "websocket") {
      return c.text("Expected Upgrade: websocket", 426)
    }

    // ルームIDを取得
    const roomId = c.req.param("roomId")

    // Durable Objectのインスタンスを取得（ルームIDごとに異なるインスタンス）
    const id = c.env.GAME_ROOM.idFromName(roomId)
    const stub = c.env.GAME_ROOM.get(id)

    // Durable Objectにリクエストを転送
    return stub.fetch(c.req.raw)
  })

export default app

export type AppType = typeof routes
