import { zValidator } from "@hono/zod-validator"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { addImageUrl, getImagesBaseUrl } from "../../lib/images"
import { bulkUpsertCardsSchema } from "../../schemas/cards"
import * as schema from "../../db/schema"

/**
 * POST /admin/cards/bulk-upsert - 複数カードを一括追加/更新
 * 同名（title）のカードが存在する場合は更新、存在しない場合は新規作成
 */
export const bulkUpsertCards = factory.createHandlers(
  zValidator("json", bulkUpsertCardsSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { cards } = c.req.valid("json")

    const results = {
      created: [] as (typeof schema.cards.$inferSelect)[],
      updated: [] as (typeof schema.cards.$inferSelect)[],
    }

    // 各カードに対してupsert処理を実行
    for (const cardData of cards) {
      // 同名のカードが存在するか確認
      const existingCards = await db
        .select()
        .from(schema.cards)
        .where(eq(schema.cards.title, cardData.title))
        .limit(1)

      if (existingCards.length > 0) {
        // 既存カードを更新
        const existingCard = existingCards[0]
        const updated = await db
          .update(schema.cards)
          .set({
            description: cardData.description,
            imageKey: cardData.imageKey ?? null,
            updatedAt: new Date(),
          })
          .where(eq(schema.cards.id, existingCard.id))
          .returning()

        results.updated.push(updated[0])
      } else {
        // 新規カードを作成
        const created = await db
          .insert(schema.cards)
          .values({
            title: cardData.title,
            description: cardData.description,
            imageKey: cardData.imageKey ?? null,
          })
          .returning()

        results.created.push(created[0])
      }
    }

    // 画像URLを追加
    const baseUrl = getImagesBaseUrl(c.env)
    const createdWithUrls = results.created.map((card) =>
      addImageUrl(card, baseUrl),
    )
    const updatedWithUrls = results.updated.map((card) =>
      addImageUrl(card, baseUrl),
    )

    return c.json(
      {
        created: createdWithUrls,
        updated: updatedWithUrls,
        summary: {
          total: cards.length,
          createdCount: results.created.length,
          updatedCount: results.updated.length,
        },
      },
      200,
    )
  },
)
