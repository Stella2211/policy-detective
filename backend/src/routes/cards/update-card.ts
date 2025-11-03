import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { addImageUrl, getImagesBaseUrl } from "../../lib/images"
import { cardIdParamSchema, updateCardSchema } from "../../schemas/cards"
import * as schema from "../../db/schema"

/**
 * PUT /admin/cards/:id - カードを更新
 */
export const updateCard = factory.createHandlers(
  zValidator("param", cardIdParamSchema),
  zValidator("json", updateCardSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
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
  },
)
