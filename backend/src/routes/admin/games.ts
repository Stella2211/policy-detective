import { createFactory } from "hono/factory"
import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { count, desc, eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../db/schema"
import { adminGameIdParamSchema } from "../../schemas/games"
import { addImageUrl, getImagesBaseUrl } from "./utils"

type Bindings = Cloudflare.Env

const factory = createFactory<{ Bindings: Bindings }>()

/**
 * GET /admin/games - ゲーム一覧を取得
 */
export const getAdminGames = factory.createHandlers(async (c) => {
  const db = drizzle(c.env.policy_detective_db, { schema })

  // ゲーム情報とルーム情報をJOIN
  const gamesData = await db
    .select({
      game: schema.games,
      room: schema.rooms,
    })
    .from(schema.games)
    .leftJoin(schema.rooms, eq(schema.games.roomId, schema.rooms.id))
    .orderBy(desc(schema.games.startedAt))

  // 各ゲームのプレイヤー数を取得
  const gamesWithPlayers = await Promise.all(
    gamesData.map(async ({ game, room }) => {
      // プレイヤー数をカウント
      const playerCount = await db
        .select({ count: count() })
        .from(schema.playerSessions)
        .where(eq(schema.playerSessions.roomId, game.roomId))
        .then((result) => result[0]?.count ?? 0)

      return {
        ...game,
        roomName: room?.name ?? "不明",
        roomStatus: room?.status ?? "不明",
        playerCount,
      }
    }),
  )

  return c.json(gamesWithPlayers)
})

/**
 * GET /admin/games/:id - ゲーム詳細を取得
 */
export const getAdminGameDetail = factory.createHandlers(
  zValidator("param", adminGameIdParamSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const { id: gameId } = c.req.valid("param")
    const baseUrl = getImagesBaseUrl(c)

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
      .filter((card) => card !== null)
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
