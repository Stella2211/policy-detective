import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { jwtAuth } from "./middleware/jwtAuth"
import type { Bindings } from "./lib/types"

// Durable Objectsをエクスポート
export { GameRoom } from "./durable-objects/GameRoom"
export { MatchmakingQueue } from "./durable-objects/MatchmakingQueue"

// General routes
import { getHealth, getRoot } from "./routes/general"

// Cards routes
import { createCard, deleteCard, getCards, updateCard } from "./routes/cards"

// Rooms routes
import {
  createRoom,
  deleteRoom,
  getRoom,
  getRooms,
  joinRoomByPassword,
  randomMatch,
  startGame,
} from "./routes/rooms"

// Games routes
import {
  createGame,
  getGame,
  getGameQuestions,
  getGames,
  updateGame,
} from "./routes/games"

// Auth routes
import {
  cleanupAuthCodes,
  requestAuthCode,
  verifyAuthCode,
  verifyToken,
} from "./routes/auth"

// Admin routes
import {
  createLog,
  deleteAdminRoom,
  getAdminGameDetail,
  getAdminGames,
  getAdminRooms,
  getLogs,
  getStats,
  stopMatching,
} from "./routes/admin"

// WebSocket routes
import { connectGameRoom, connectMatchmakingQueue } from "./routes/websocket"

const app = new Hono<{ Bindings: Bindings }>()

// グローバルミドルウェア
app.use("*", logger())
app.use("*", cors())

// 管理者エンドポイント用のJWT認証ミドルウェア
app.use("/admin/*", jwtAuth)

const routes = app
  // General endpoints
  .get("/", ...getRoot)
  .get("/health", ...getHealth)
  // Cards endpoints
  .get("/cards", ...getCards)
  // Rooms endpoints
  .get("/rooms", ...getRooms)
  .post("/rooms", ...createRoom)
  .post("/rooms/random-match", ...randomMatch)
  .post("/rooms/join-by-password", ...joinRoomByPassword)
  .get("/rooms/:id", ...getRoom)
  .post("/rooms/:id/start-game", ...startGame)
  .delete("/rooms/:id", ...deleteRoom)
  // Games endpoints
  .get("/games", ...getGames)
  .post("/games", ...createGame)
  .get("/games/:id", ...getGame)
  .put("/games/:id", ...updateGame)
  .get("/games/:id/questions", ...getGameQuestions)
  // Auth endpoints (未保護)
  .post("/auth/request-code", ...requestAuthCode)
  .post("/auth/verify-code", ...verifyAuthCode)
  .post("/auth/verify-token", ...verifyToken)
  // Admin endpoints (JWT認証で保護)
  .post("/admin/auth/cleanup-codes", ...cleanupAuthCodes)
  .get("/admin/stats", ...getStats)
  .get("/admin/logs", ...getLogs)
  .post("/admin/logs", ...createLog)
  .get("/admin/games", ...getAdminGames)
  .get("/admin/games/:id", ...getAdminGameDetail)
  .get("/admin/rooms", ...getAdminRooms)
  .post("/admin/rooms/stop-matching", ...stopMatching)
  .delete("/admin/rooms/:roomId", ...deleteAdminRoom)
  .post("/admin/cards", ...createCard)
  .put("/admin/cards/:id", ...updateCard)
  .delete("/admin/cards/:id", ...deleteCard)
  // WebSocket endpoints
  .get("/ws/:roomId", ...connectGameRoom)
  .get("/ws/matchmaking/queue", ...connectMatchmakingQueue)

export default app

export type AppType = typeof routes
