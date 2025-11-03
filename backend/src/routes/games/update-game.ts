import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { gameIdParamSchema, updateGameSchema } from "../../schemas/games"
import * as schema from "../../db/schema"

/**
 * PUT /games/:id - ゲームを更新（結果記録）
 */
export const updateGame = factory.createHandlers(
  zValidator("param", gameIdParamSchema),
  zValidator("json", updateGameSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id } = c.req.valid("param")
    const body = c.req.valid("json")

    // ゲームを更新
    const result = await db
      .update(schema.games)
      .set({
        questionsCount: body.questionsCount,
        result: body.result,
        guessedCardId: body.guessedCardId,
        finishedAt: body.finishedAt ? new Date(body.finishedAt) : new Date(),
      })
      .where(eq(schema.games.id, id))
      .returning()

    if (result.length === 0) {
      throw new HTTPException(404, { message: "Game not found" })
    }

    // 部屋のステータスを finished に更新
    await db
      .update(schema.rooms)
      .set({ status: "finished", closedAt: new Date() })
      .where(eq(schema.rooms.id, result[0].roomId))

    return c.json(result[0])
  },
)
