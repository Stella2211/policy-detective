import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { cardIdParamSchema } from "../../schemas/cards"
import * as schema from "../../db/schema"

/**
 * DELETE /admin/cards/:id - カードを削除
 */
export const deleteCard = factory.createHandlers(
  zValidator("param", cardIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id } = c.req.valid("param")

    const result = await db
      .delete(schema.cards)
      .where(eq(schema.cards.id, id))
      .returning()

    if (result.length === 0) {
      throw new HTTPException(404, { message: "Card not found" })
    }

    return c.json({ message: "Card deleted successfully" })
  },
)
