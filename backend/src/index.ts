import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { createLog, getLogs, getStats } from "./routes/admin"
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

type Bindings = CloudflareBindings

const app = new Hono<{ Bindings: Bindings }>()

// ミドルウェア
app.use("*", logger())
app.use("*", cors())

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
  .get("/admin/stats", getStats)
  .get("/admin/logs", getLogs)
  .post("/admin/logs", createLog)
  .post("/admin/cards", createCard)
  .put("/admin/cards/:id", updateCard)
  .delete("/admin/cards/:id", deleteCard)

export default app

export type AppType = typeof routes
