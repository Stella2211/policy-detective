import type { Context } from "hono"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"

type Bindings = CloudflareBindings

/**
 * GET /cards - カード一覧を取得
 */
export const getCards = async (c: Context<{ Bindings: Bindings }>) => {
	const db = drizzle(c.env.policy_detective_db, { schema })
	const cards = await db.select().from(schema.cards)
	return c.json(cards)
}

/**
 * POST /cards - 新しいカードを作成
 */
export const createCard = async (c: Context<{ Bindings: Bindings }>) => {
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
}
