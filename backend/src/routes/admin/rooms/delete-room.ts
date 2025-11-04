import { eq } from "drizzle-orm"
import { zValidator } from "@hono/zod-validator"
import { z } from "zod"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import * as schema from "../../../db/schema"

const deleteRoomSchema = z.object({
  roomId: z.string().uuid(),
})

/**
 * DELETE /admin/rooms/:id - ルームを削除
 * 関連データ（roomCards, playerSessions）もCASCADE DELETEで自動削除
 */
export const deleteAdminRoom = factory.createHandlers(
  zValidator("param", deleteRoomSchema),
  async (c) => {
    const { roomId } = c.req.valid("param")
    const db = createDb(c.env.policy_detective_db)

    // ルームの存在確認
    const room = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.id, roomId))
      .then((rows) => rows[0])

    if (!room) {
      return c.json({ error: "ルームが見つかりません" }, 404)
    }

    // ルームを削除（CASCADE DELETEで関連データも自動削除）
    await db.delete(schema.rooms).where(eq(schema.rooms.id, roomId))

    return c.json({ success: true, roomId })
  },
)
