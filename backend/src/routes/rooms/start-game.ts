import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { roomIdParamSchema } from "../../schemas/rooms"
import * as schema from "../../db/schema"

/**
 * POST /rooms/:id/start-game - マッチングを終了してカード選択段階に移行
 */
export const startGame = factory.createHandlers(
  zValidator("param", roomIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id } = c.req.valid("param")

    // ルームの存在確認
    const room = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.id, id))
      .limit(1)

    if (room.length === 0) {
      throw new HTTPException(404, { message: "Room not found" })
    }

    // ステータスを card_selecting に更新
    const result = await db
      .update(schema.rooms)
      .set({ status: "card_selecting" })
      .where(eq(schema.rooms.id, id))
      .returning()

    return c.json(result[0])
  },
)
