import { createFactory } from "hono/factory"
import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import {
  createGameSchema,
  gameIdParamSchema,
  updateGameSchema,
} from "../schemas/games"

type Bindings = Cloudflare.Env

const factory = createFactory<{ Bindings: Bindings }>()

/**
 * GET /games - ゲーム一覧を取得
 */
export const getGames = factory.createHandlers(async (c) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const games = await db.select().from(schema.games)
  return c.json(games)
})

/**
 * GET /games/:id - ゲーム詳細を取得
 */
export const getGame = factory.createHandlers(
  zValidator("param", gameIdParamSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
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

/**
 * POST /games - ゲームを作成（カード選択）
 * 政治家がカードを選択した際に呼ばれ、ゲームを開始する
 */
export const createGame = factory.createHandlers(
  zValidator("json", createGameSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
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

/**
 * PUT /games/:id - ゲームを更新（結果記録）
 */
export const updateGame = factory.createHandlers(
  zValidator("param", gameIdParamSchema),
  zValidator("json", updateGameSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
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

/**
 * GET /games/:id/questions - ゲームの質問・回答一覧を取得
 */
export const getGameQuestions = factory.createHandlers(
  zValidator("param", gameIdParamSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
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
