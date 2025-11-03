import { zValidator } from "@hono/zod-validator"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { createGameSchema } from "../../schemas/games"
import * as schema from "../../db/schema"

/**
 * POST /games - ゲームを作成（カード選択）
 * 政治家がカードを選択した際に呼ばれ、ゲームを開始する
 */
export const createGame = factory.createHandlers(
  zValidator("json", createGameSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const body = c.req.valid("json")

    // UUIDの生成
    const gameId = crypto.randomUUID()

    // ゲームを作成
    const result = await db
      .insert(schema.games)
      .values({
        id: gameId,
        roomId: body.roomId,
        selectedCardId: body.selectedCardId,
        politicianPlayerId: body.politicianPlayerId,
        detectivePlayerIds: JSON.stringify(body.detectivePlayerIds),
      })
      .returning()

    // 部屋のステータスを playing に更新
    await db
      .update(schema.rooms)
      .set({ status: "playing" })
      .where(eq(schema.rooms.id, body.roomId))

    return c.json(result[0], 201)
  },
)
