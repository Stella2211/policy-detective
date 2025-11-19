import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { jwtAuth } from "~/middleware/jwtAuth"
import type { Bindings } from "~/lib/types"

// Durable Objectsをエクスポート
export { GameRoom } from "~/durable-objects/GameRoom"
export { MatchmakingQueue } from "~/durable-objects/MatchmakingQueue"

// General routes
import { getHealth } from "@/general/get-health"
import { getRoot } from "@/general/get-root"

// Cards routes
import { createCard } from "@/cards/create-card"
import { deleteCard } from "@/cards/delete-card"
import { bulkDeleteCards } from "@/cards/bulk-delete-cards"
import { bulkUpsertCards } from "@/cards/bulk-upsert-cards"
import { getCards } from "@/cards/get-cards"
import { updateCard } from "@/cards/update-card"

// Rooms routes
import { createRoom } from "@/rooms/create-room"
import { deleteRoom } from "@/rooms/delete-room"
import { getChatHistory } from "@/rooms/get-chat-history"
import { getRoom } from "@/rooms/get-room"
import { getRooms } from "@/rooms/get-rooms"
import { joinRoomByPassword } from "@/rooms/join-by-password"
import { randomMatch } from "@/rooms/random-match"
import { startGame } from "@/rooms/start-game"
import { suggestQuestion } from "@/rooms/suggest-question"

// Auth routes
import { cleanupAuthCodes } from "@/auth/cleanup-codes"
import { requestAuthCode } from "@/auth/request-code"
import { verifyAuthCode } from "@/auth/verify-code"
import { verifyToken } from "@/auth/verify-token"

// Settings routes
import { getSetting } from "@/settings/get-setting"
import { updateSetting } from "@/settings/update-setting"

// Admin routes
import { createLog } from "@/admin/logs/create-log"
import { getLogs } from "@/admin/logs/get-logs"
import { deleteAdminRoom } from "@/admin/rooms/delete-room"
import { getAdminRoomDetail } from "@/admin/rooms/get-room-detail"
import { getAdminRooms } from "@/admin/rooms/get-rooms"
import { stopMatching } from "@/admin/rooms/stop-matching"
import { getStats } from "@/admin/stats/get-stats"

// WebSocket routes
import { connectGameRoom } from "@/websocket/game-room"
import { connectMatchmakingQueue } from "@/websocket/matchmaking-queue"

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
  .get("/rooms/:roomId/chat", ...getChatHistory)
  .post("/rooms/:roomId/suggest-question", ...suggestQuestion)
  .post("/rooms/:id/start-game", ...startGame)
  .delete("/rooms/:id", ...deleteRoom)
  // Auth endpoints (未保護)
  .post("/auth/request-code", ...requestAuthCode)
  .post("/auth/verify-code", ...verifyAuthCode)
  .post("/auth/verify-token", ...verifyToken)
  // Settings endpoints
  .get("/settings/:key", ...getSetting)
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
  .post("/admin/cards/bulk-delete", ...bulkDeleteCards)
  .post("/admin/cards/bulk-upsert", ...bulkUpsertCards)
  .put("/admin/settings/:key", ...updateSetting)
  // WebSocket endpoints
  .get("/ws/:roomId", ...connectGameRoom)
  .get("/ws/matchmaking/queue", ...connectMatchmakingQueue)

export default app

export type AppType = typeof routes
