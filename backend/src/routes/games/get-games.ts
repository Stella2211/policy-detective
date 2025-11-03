import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import * as schema from "../../db/schema"

/**
 * GET /games - ゲーム一覧を取得
 */
export const getGames = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)
  const games = await db.select().from(schema.games)
  return c.json(games)
})
