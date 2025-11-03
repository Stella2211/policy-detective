import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import * as schema from "../../db/schema"

/**
 * GET /rooms - マッチング中のルーム一覧を取得
 */
export const getRooms = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)

  // マッチング中のルームのみを返す
  const rooms = await db
    .select()
    .from(schema.rooms)
    .where(eq(schema.rooms.status, "matching"))

  return c.json(rooms)
})
