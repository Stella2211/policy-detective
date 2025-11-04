import { desc } from "drizzle-orm"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import * as schema from "../../../db/schema"

/**
 * GET /admin/rooms - ルーム一覧を取得
 * すべてのルーム情報を作成日時の降順で返す
 */
export const getAdminRooms = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)

  // ルーム一覧を取得
  const rooms = await db
    .select()
    .from(schema.rooms)
    .orderBy(desc(schema.rooms.createdAt))

  return c.json(rooms)
})
