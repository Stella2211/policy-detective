import type { Context } from "hono"
import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import { z } from "zod"
import * as schema from "../db/schema"
import { createCardSchema, updateCardSchema, cardIdParamSchema } from "../schemas/cards"

type Bindings = Cloudflare.Env

// Zodバリデーションスキーマ
const createCardSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  imageKey: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
})

const updateCardSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  imageKey: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
})

// imagesサービスのベースURL（開発環境とプロダクション環境で切り替え）
const getImagesBaseUrl = (env: Bindings) => {
  // プロダクション環境の判定
  const isProduction = env.ENVIRONMENT === "production"
  return isProduction
    ? "https://images.policy-detective.starry-night.dev"
    : "http://localhost:3002"
}

/**
 * カードデータにimageUrlを追加
 */
const addImageUrl = (
  card: typeof schema.cards.$inferSelect,
  baseUrl: string,
) => {
  return {
    ...card,
    imageUrl: card.imageKey ? `${baseUrl}/${card.imageKey}` : null,
  }
}

/**
 * GET /cards - カード一覧を取得
 */
export const getCards = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const cards = await db.select().from(schema.cards)
  const baseUrl = getImagesBaseUrl(c.env)

  return c.json(cards.map((card) => addImageUrl(card, baseUrl)))
}

/**
 * POST /cards - 新しいカードを作成
 */
export const createCardValidator = zValidator("json", createCardSchema)
export const createCard = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const body = c.req.valid("json")

  const result = await db
    .insert(schema.cards)
    .values({
      title: body.title,
      description: body.description,
      imageKey: body.imageKey ?? null,
    })
    .returning()

  const baseUrl = getImagesBaseUrl(c.env)
  return c.json(addImageUrl(result[0], baseUrl), 201)
}

/**
 * PUT /cards/:id - カードを更新
 */
export const updateCardParamValidator = zValidator("param", cardIdParamSchema)
export const updateCardBodyValidator = zValidator("json", updateCardSchema)
export const updateCard = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const { id } = c.req.valid("param")
  const body = c.req.valid("json")

  const result = await db
    .update(schema.cards)
    .set({
      title: body.title,
      description: body.description,
      imageKey: body.imageKey,
      isActive: body.isActive,
      updatedAt: new Date(),
    })
    .where(eq(schema.cards.id, id))
    .returning()

  if (result.length === 0) {
    throw new HTTPException(404, { message: "Card not found" })
  }

  const baseUrl = getImagesBaseUrl(c.env)
  return c.json(addImageUrl(result[0], baseUrl))
}

/**
 * DELETE /cards/:id - カードを削除
 */
export const deleteCardValidator = zValidator("param", cardIdParamSchema)
export const deleteCard = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const { id } = c.req.valid("param")

  const result = await db
    .delete(schema.cards)
    .where(eq(schema.cards.id, id))
    .returning()

  if (result.length === 0) {
    throw new HTTPException(404, { message: "Card not found" })
  }

  return c.json({ message: "Card deleted successfully" })
}
