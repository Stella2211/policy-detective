import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { cardIdParamSchema } from "../../schemas/cards"
import * as schema from "../../db/schema"

/**
 * DELETE /admin/cards/:id - カードを削除
 * 関連するroomCardsを先に削除してからカードを削除
 */
export const deleteCard = factory.createHandlers(
  zValidator("param", cardIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id } = c.req.valid("param")

    // カードが存在するか確認
    const existingCard = await db
      .select()
      .from(schema.cards)
      .where(eq(schema.cards.id, id))
      .limit(1)

    if (existingCard.length === 0) {
      throw new HTTPException(404, { message: "Card not found" })
    }

    // FOREIGN KEY制約を回避するため、関連するroomCardsを先に削除
    await db.delete(schema.roomCards).where(eq(schema.roomCards.cardId, id))

    // カードを削除
    await db.delete(schema.cards).where(eq(schema.cards.id, id))

    return c.json({ message: "Card deleted successfully" })
  },
)
