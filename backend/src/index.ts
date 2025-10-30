import { drizzle } from "drizzle-orm/d1"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import * as schema from "./db/schema"

type Bindings = CloudflareBindings

const app = new Hono<{ Bindings: Bindings }>()

// ミドルウェア
app.use("*", logger())
app.use("*", cors())

const routes = app
	.get("/", (c) => {
		return c.json({
			message: "Policy Detective API",
			version: "1.0.0",
		})
	})
	.get("/health", (c) => {
		return c.json({ status: "ok", timestamp: new Date().toISOString() })
	})
	.get("/cards", async (c) => {
		const db = drizzle(c.env.policy_detective_db, { schema })
		const cards = await db.select().from(schema.cards)
		return c.json(cards)
	})
	.get("/rooms", async (c) => {
		const db = drizzle(c.env.policy_detective_db, { schema })
		const rooms = await db.select().from(schema.rooms)
		return c.json(rooms)
	})
	.post("/cards", async (c) => {
		const db = drizzle(c.env.policy_detective_db, { schema })
		const body = await c.req.json()

		const result = await db
			.insert(schema.cards)
			.values({
				title: body.title,
				description: body.description,
				imageUrl: body.imageUrl || null,
			})
			.returning()

		return c.json(result[0], 201)
	})

export default app

export type AppType = typeof routes
