import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import {
  createLog,
  createLogValidator,
  getAdminGameDetail,
  getAdminGameDetailValidator,
  getAdminGames,
  getLogs,
  getLogsValidator,
  getStats,
} from "./routes/admin"
import {
  cleanupAuthCodes,
  requestAuthCode,
  verifyAuthCode,
  verifyAuthCodeValidator,
  verifyToken,
  verifyTokenValidator,
} from "./routes/auth"
import {
  createCard,
  createCardValidator,
  deleteCard,
  deleteCardValidator,
  getCards,
  updateCard,
  updateCardBodyValidator,
  updateCardParamValidator,
} from "./routes/cards"
import {
  createGame,
  createGameValidator,
  getGame,
  getGameQuestions,
  getGameQuestionsValidator,
  getGames,
  getGameValidator,
  updateGame,
  updateGameBodyValidator,
  updateGameParamValidator,
} from "./routes/games"
import { getHealth, getRoot } from "./routes/general"
import {
  createRoom,
  createRoomValidator,
  deleteRoom,
  deleteRoomValidator,
  getRoom,
  getRoomValidator,
  getRooms,
  joinRoom,
  joinRoomBodyValidator,
  joinRoomParamValidator,
  startGame,
  startGameValidator,
} from "./routes/rooms"
import { jwtAuth } from "./middleware/jwtAuth"

type Bindings = Cloudflare.Env

// GameRoom Durable Objectをエクスポート
export { GameRoom } from "./durable-objects/GameRoom"

const app = new Hono<{ Bindings: Bindings }>()

// グローバルミドルウェア
app.use("*", logger())
app.use("*", cors())

// 管理者エンドポイント用のJWT認証ミドルウェア
app.use("/admin/*", jwtAuth)

const routes = app
  .get("/", getRoot)
  .get("/health", getHealth)
  .get("/cards", getCards)
  .get("/rooms", getRooms)
  .post("/rooms", createRoomValidator, createRoom)
  .get("/rooms/:id", getRoomValidator, getRoom)
  .post("/rooms/:id/join", joinRoomParamValidator, joinRoomBodyValidator, joinRoom)
  .post("/rooms/:id/start-game", startGameValidator, startGame)
  .delete("/rooms/:id", deleteRoomValidator, deleteRoom)
  .get("/games", getGames)
  .post("/games", createGameValidator, createGame)
  .get("/games/:id", getGameValidator, getGame)
  .put("/games/:id", updateGameParamValidator, updateGameBodyValidator, updateGame)
  .get("/games/:id/questions", getGameQuestionsValidator, getGameQuestions)
  // 認証エンドポイント（未保護）
  .post("/auth/request-code", requestAuthCode)
  .post("/auth/verify-code", verifyAuthCodeValidator, verifyAuthCode)
  .post("/auth/verify-token", verifyTokenValidator, verifyToken)
  // 管理者エンドポイント（adminAuthミドルウェアで保護）
  .post("/admin/auth/cleanup-codes", cleanupAuthCodes)
  .get("/admin/stats", getStats)
  .get("/admin/logs", getLogsValidator, getLogs)
  .post("/admin/logs", createLogValidator, createLog)
  .get("/admin/games", getAdminGames)
  .get("/admin/games/:id", getAdminGameDetailValidator, getAdminGameDetail)
  .post("/admin/cards", createCardValidator, createCard)
  .put("/admin/cards/:id", updateCardParamValidator, updateCardBodyValidator, updateCard)
  .delete("/admin/cards/:id", deleteCardValidator, deleteCard)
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
