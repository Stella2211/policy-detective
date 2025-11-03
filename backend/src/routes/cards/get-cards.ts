import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { addImageUrl, getImagesBaseUrl } from "../../lib/images"
import * as schema from "../../db/schema"

/**
 * GET /cards - カード一覧を取得
 */
export const getCards = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)
  const cards = await db.select().from(schema.cards)
  const baseUrl = getImagesBaseUrl(c.env)

  return c.json(cards.map((card) => addImageUrl(card, baseUrl)))
})
