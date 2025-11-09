import { eq } from "drizzle-orm"
import { zValidator } from "@hono/zod-validator"
import { z } from "zod"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import { logError } from "../../../lib/logger"
import * as schema from "../../../db/schema"

const stopMatchingSchema = z.object({
  roomId: z.string().uuid(),
})

/**
 * POST /admin/rooms/stop-matching - マッチングを中止
 * ルームの状態をmatching_failedに変更し、WebSocketで解散通知を送信
 */
export const stopMatching = factory.createHandlers(
  zValidator("json", stopMatchingSchema),
  async (c) => {
    const { roomId } = c.req.valid("json")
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

    // ルームの状態をmatching_failedに変更
    await db
      .update(schema.rooms)
      .set({
        status: "matching_failed",
        closedAt: new Date(),
      })
      .where(eq(schema.rooms.id, roomId))

    // Durable Objectへの通知（WebSocketでプレイヤーに解散通知）
    let notificationSuccess = true
    try {
      const durableObjectId = c.env.GAME_ROOM.idFromName(roomId)
      const durableObject = c.env.GAME_ROOM.get(durableObjectId)

      // Durable Objectに解散通知を送信するための内部APIを呼び出し
      await durableObject.fetch(
        new Request(`https://dummy/admin-disband`, {
          method: "POST",
        }),
      )
    } catch (error) {
      logError(c.env, "POST /admin/rooms/stop-matching (notify DO)", error)
      notificationSuccess = false
      // Durable Object通知に失敗してもDBは更新済みなのでエラーにはしない
    }

    return c.json({
      success: true,
      roomId,
      ...(notificationSuccess
        ? {}
        : {
            warning:
              "ルームステータスは更新されましたが、プレイヤーへの通知に失敗しました",
          }),
    })
  },
)
