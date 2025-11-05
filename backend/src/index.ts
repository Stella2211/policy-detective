import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { jwtAuth } from "./middleware/jwtAuth"
import type { Bindings } from "./lib/types"

// Durable Objectsをエクスポート
export { GameRoom } from "./durable-objects/GameRoom"
export { MatchmakingQueue } from "./durable-objects/MatchmakingQueue"

// General routes
import { getHealth } from "./routes/general/get-health"
import { getRoot } from "./routes/general/get-root"

// Cards routes
import { createCard } from "./routes/cards/create-card"
import { deleteCard } from "./routes/cards/delete-card"
import { getCards } from "./routes/cards/get-cards"
import { updateCard } from "./routes/cards/update-card"

// Rooms routes
import { createRoom } from "./routes/rooms/create-room"
import { deleteRoom } from "./routes/rooms/delete-room"
import { getRoom } from "./routes/rooms/get-room"
import { getRooms } from "./routes/rooms/get-rooms"
import { joinRoomByPassword } from "./routes/rooms/join-by-password"
import { randomMatch } from "./routes/rooms/random-match"
import { startGame } from "./routes/rooms/start-game"

// Auth routes
import { cleanupAuthCodes } from "./routes/auth/cleanup-codes"
import { requestAuthCode } from "./routes/auth/request-code"
import { verifyAuthCode } from "./routes/auth/verify-code"
import { verifyToken } from "./routes/auth/verify-token"

// Admin routes
import { createLog } from "./routes/admin/logs/create-log"
import { getLogs } from "./routes/admin/logs/get-logs"
import { deleteAdminRoom } from "./routes/admin/rooms/delete-room"
import { getAdminRoomDetail } from "./routes/admin/rooms/get-room-detail"
import { getAdminRooms } from "./routes/admin/rooms/get-rooms"
import { stopMatching } from "./routes/admin/rooms/stop-matching"
import { getStats } from "./routes/admin/stats/get-stats"

// WebSocket routes
import { connectGameRoom } from "./routes/websocket/game-room"
import { connectMatchmakingQueue } from "./routes/websocket/matchmaking-queue"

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
  // Auth endpoints (未保護)
  .post("/auth/request-code", ...requestAuthCode)
  .post("/auth/verify-code", ...verifyAuthCode)
  .post("/auth/verify-token", ...verifyToken)
  // Admin endpoints (JWT認証で保護)
  .post("/admin/auth/cleanup-codes", ...cleanupAuthCodes)
  .get("/admin/stats", ...getStats)
  .get("/admin/logs", ...getLogs)
  .post("/admin/logs", ...createLog)
  .get("/admin/rooms", ...getAdminRooms)
  .get("/admin/rooms/:roomId", ...getAdminRoomDetail)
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
