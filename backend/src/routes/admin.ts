import type { Context } from "hono"
import { count, desc, eq, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"

type Bindings = CloudflareBindings

/**
 * 画像URLのベースURLを取得
 */
const getImagesBaseUrl = (c: Context<{ Bindings: Bindings }>) => {
  const isProduction = c.env.ENVIRONMENT === "production"
  return isProduction
    ? "https://images.policy-detective.starry-night.dev"
    : "http://localhost:3002"
}

/**
 * カード情報にimageUrlを追加
 */
const addImageUrl = (
  card: typeof schema.cards.$inferSelect,
  baseUrl: string,
) => {
  return {
    ...card,
    imageUrl: card.imageKey ? `${baseUrl}/${card.imageKey}` : null,
  }
}

/**
 * GET /admin/stats - 統計情報を取得
 */
export const getStats = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })

  // カードの総数
  const totalCards = await db
    .select({ count: count() })
    .from(schema.cards)
    .then((result) => result[0]?.count ?? 0)

  // アクティブなカード数
  const activeCards = await db
    .select({ count: count() })
    .from(schema.cards)
    .where(eq(schema.cards.isActive, true))
    .then((result) => result[0]?.count ?? 0)

  // ゲームの総数
  const totalGames = await db
    .select({ count: count() })
    .from(schema.games)
    .then((result) => result[0]?.count ?? 0)

  // 探偵の勝利数
  const detectiveWins = await db
    .select({ count: count() })
    .from(schema.games)
    .where(eq(schema.games.result, "detective_win"))
    .then((result) => result[0]?.count ?? 0)

  // 政治家の勝利数
  const politicianWins = await db
    .select({ count: count() })
    .from(schema.games)
    .where(eq(schema.games.result, "politician_win"))
    .then((result) => result[0]?.count ?? 0)

  // ルームの総数
  const totalRooms = await db
    .select({ count: count() })
    .from(schema.rooms)
    .then((result) => result[0]?.count ?? 0)

  // アクティブなルーム数（waiting または playing）
  const activeRooms = await db
    .select({ count: count() })
    .from(schema.rooms)
    .where(sql`${schema.rooms.status} IN ('waiting', 'playing')`)
    .then((result) => result[0]?.count ?? 0)

  // 平均質問回数
  const avgQuestions = await db
    .select({
      avg: sql<number>`AVG(${schema.games.questionsCount})`,
    })
    .from(schema.games)
    .where(sql`${schema.games.result} IS NOT NULL`)
    .then((result) => result[0]?.avg ?? 0)

  return c.json({
    cards: {
      total: totalCards,
      active: activeCards,
    },
    games: {
      total: totalGames,
      detectiveWins,
      politicianWins,
      avgQuestions: Math.round(avgQuestions * 100) / 100,
    },
    rooms: {
      total: totalRooms,
      active: activeRooms,
    },
  })
}

/**
 * GET /admin/logs - 管理ログ一覧を取得
 */
export const getLogs = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })

  // クエリパラメータから件数を取得（デフォルト100件）
  const limit = Number(c.req.query("limit") ?? "100")

  const logs = await db
    .select()
    .from(schema.adminLogs)
    .orderBy(desc(schema.adminLogs.createdAt))
    .limit(limit)

  return c.json(logs)
}

/**
 * POST /admin/logs - 管理ログを記録
 */
export const createLog = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const body = await c.req.json()

  // クライアントのIPアドレスを取得
  const ipAddress =
    c.req.header("CF-Connecting-IP") || c.req.header("X-Forwarded-For") || null

  // User-Agentを取得
  const userAgent = c.req.header("User-Agent") || null

  const result = await db
    .insert(schema.adminLogs)
    .values({
      action: body.action,
      details: body.details ? JSON.stringify(body.details) : null,
      ipAddress,
      userAgent,
    })
    .returning()

  return c.json(result[0], 201)
}

/**
 * GET /admin/games - ゲーム一覧を取得
 */
export const getAdminGames = async (c: Context<{ Bindings: Bindings }>) => {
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
}

/**
 * GET /admin/games/:id - ゲーム詳細を取得
 */
export const getAdminGameDetail = async (
  c: Context<{ Bindings: Bindings }>,
) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const gameId = c.req.param("id")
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
    return c.json({ error: "ゲームが見つかりません" }, 404)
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
}
