import { zValidator } from "@hono/zod-validator"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { addImageUrl, getImagesBaseUrl } from "../../lib/images"
import { createCardSchema } from "../../schemas/cards"
import * as schema from "../../db/schema"

/**
 * POST /admin/cards - 新しいカードを作成
 */
export const createCard = factory.createHandlers(
  zValidator("json", createCardSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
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
  },
)
