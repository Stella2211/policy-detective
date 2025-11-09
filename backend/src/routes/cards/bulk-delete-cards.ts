import { zValidator } from "@hono/zod-validator"
import { inArray } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { bulkDeleteCardsSchema } from "../../schemas/cards"
import * as schema from "../../db/schema"

/**
 * POST /admin/cards/bulk-delete - 複数カードを一括削除
 * 関連するroomCardsを先に削除してからカードを削除
 */
export const bulkDeleteCards = factory.createHandlers(
  zValidator("json", bulkDeleteCardsSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { ids } = c.req.valid("json")

    // カードが存在するか確認
    const existingCards = await db
      .select({ id: schema.cards.id })
      .from(schema.cards)
      .where(inArray(schema.cards.id, ids))

    const existingIds = existingCards.map((card) => card.id)
    const notFoundIds = ids.filter((id) => !existingIds.includes(id))

    if (notFoundIds.length > 0) {
      return c.json(
        {
          message: "一部のカードが見つかりませんでした",
          notFoundIds,
        },
        404,
      )
    }

    // FOREIGN KEY制約を回避するため、関連するroomCardsを先に削除
    await db
      .delete(schema.roomCards)
      .where(inArray(schema.roomCards.cardId, ids))

    // カードを一括削除
    await db.delete(schema.cards).where(inArray(schema.cards.id, ids))

    return c.json({
      message: "Cards deleted successfully",
      deletedCount: ids.length,
    })
  },
)
