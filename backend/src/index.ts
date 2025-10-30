import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { createCard, getCards } from "./routes/cards"
import { getHealth, getRoot } from "./routes/general"
import { getRooms } from "./routes/rooms"

type Bindings = CloudflareBindings

const app = new Hono<{ Bindings: Bindings }>()

// ミドルウェア
app.use("*", logger())
app.use("*", cors())

const routes = app
	.get("/", getRoot)
	.get("/health", getHealth)
	.get("/cards", getCards)
	.post("/cards", createCard)
	.get("/rooms", getRooms)

export default app

export type AppType = typeof routes
