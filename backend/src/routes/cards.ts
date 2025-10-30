import type { Context } from "hono"
import { eq } from "drizzle-orm"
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

/**
 * PUT /cards/:id - カードを更新
 */
export const updateCard = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const id = Number(c.req.param("id"))
  const body = await c.req.json()

  const result = await db
    .update(schema.cards)
    .set({
      title: body.title,
      description: body.description,
      imageUrl: body.imageUrl,
      isActive: body.isActive,
      updatedAt: new Date(),
    })
    .where(eq(schema.cards.id, id))
    .returning()

  if (result.length === 0) {
    return c.json({ error: "Card not found" }, 404)
  }

  return c.json(result[0])
}

/**
 * DELETE /cards/:id - カードを削除
 */
export const deleteCard = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const id = Number(c.req.param("id"))

  const result = await db
    .delete(schema.cards)
    .where(eq(schema.cards.id, id))
    .returning()

  if (result.length === 0) {
    return c.json({ error: "Card not found" }, 404)
  }

  return c.json({ message: "Card deleted successfully" })
}
