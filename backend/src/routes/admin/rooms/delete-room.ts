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
 * 関連データ（roomCards, playerSessions, games, questions）も連鎖削除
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

    // 関連するゲームIDを取得
    const games = await db
      .select({ id: schema.games.id })
      .from(schema.games)
      .where(eq(schema.games.roomId, roomId))

    // 質問を削除（ゲームに紐づく）
    for (const game of games) {
      await db.delete(schema.questions).where(eq(schema.questions.gameId, game.id))
    }

    // ゲームを削除
    await db.delete(schema.games).where(eq(schema.games.roomId, roomId))

    // プレイヤーセッションを削除
    await db
      .delete(schema.playerSessions)
      .where(eq(schema.playerSessions.roomId, roomId))

    // ルームカードを削除
    await db.delete(schema.roomCards).where(eq(schema.roomCards.roomId, roomId))

    // ルーム本体を削除
    await db.delete(schema.rooms).where(eq(schema.rooms.id, roomId))

    return c.json({ success: true, roomId })
  },
)
