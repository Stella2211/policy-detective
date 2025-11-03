import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { count, eq } from "drizzle-orm"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import { addImageUrl, getImagesBaseUrl } from "../../../lib/images"
import { adminGameIdParamSchema } from "../../../schemas/games"
import * as schema from "../../../db/schema"

/**
 * GET /admin/games/:id - ゲーム詳細を取得
 */
export const getAdminGameDetail = factory.createHandlers(
  zValidator("param", adminGameIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id: gameId } = c.req.valid("param")
    const baseUrl = getImagesBaseUrl(c.env)

    // ゲーム情報とルーム情報を取得
    const gameData = await db
      .select({
        game: schema.games,
        room: schema.rooms,
      })
      .from(schema.games)
      .leftJoin(schema.rooms, eq(schema.games.roomId, schema.rooms.id))
      .where(eq(schema.games.id, gameId))
      .then((result) => result[0])

    if (!gameData) {
      throw new HTTPException(404, { message: "ゲームが見つかりません" })
    }

    // プレイヤー数を取得
    const playerCount = await db
      .select({ count: count() })
      .from(schema.playerSessions)
      .where(eq(schema.playerSessions.roomId, gameData.game.roomId))
      .then((result) => result[0]?.count ?? 0)

    // カード一覧を取得
    const roomCardsData = await db
      .select({
        card: schema.cards,
      })
      .from(schema.roomCards)
      .leftJoin(schema.cards, eq(schema.roomCards.cardId, schema.cards.id))
      .where(eq(schema.roomCards.roomId, gameData.game.roomId))

    const cards = roomCardsData
      .map((item) => item.card)
      .filter((card): card is typeof schema.cards.$inferSelect => card !== null)
      .map((card) => addImageUrl(card, baseUrl))

    // 質問・回答履歴を取得
    const questionsData = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.gameId, gameId))
      .orderBy(schema.questions.questionNumber)

    return c.json({
      ...gameData.game,
      roomName: gameData.room?.name ?? "不明",
      roomStatus: gameData.room?.status ?? "不明",
      playerCount,
      cards,
      questions: questionsData,
    })
  },
)
