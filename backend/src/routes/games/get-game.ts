import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { gameIdParamSchema } from "../../schemas/games"
import * as schema from "../../db/schema"

/**
 * GET /games/:id - ゲーム詳細を取得
 */
export const getGame = factory.createHandlers(
  zValidator("param", gameIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id } = c.req.valid("param")

    const game = await db
      .select()
      .from(schema.games)
      .where(eq(schema.games.id, id))
      .limit(1)

    if (game.length === 0) {
      throw new HTTPException(404, { message: "Game not found" })
    }

    return c.json(game[0])
  },
)
