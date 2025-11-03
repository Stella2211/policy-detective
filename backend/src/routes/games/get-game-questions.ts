import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { gameIdParamSchema } from "../../schemas/games"
import * as schema from "../../db/schema"

/**
 * GET /games/:id/questions - ゲームの質問・回答一覧を取得
 */
export const getGameQuestions = factory.createHandlers(
  zValidator("param", gameIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id: gameId } = c.req.valid("param")

    // ゲームの存在確認
    const game = await db
      .select()
      .from(schema.games)
      .where(eq(schema.games.id, gameId))
      .limit(1)

    if (game.length === 0) {
      throw new HTTPException(404, { message: "Game not found" })
    }

    // 質問一覧を取得
    const questions = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.gameId, gameId))
      .orderBy(schema.questions.questionNumber)

    return c.json(questions)
  },
)
