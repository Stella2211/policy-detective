import { count, eq, sql } from "drizzle-orm"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import * as schema from "../../../db/schema"

/**
 * GET /admin/stats - 統計情報を取得
 */
export const getStats = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)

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

  // アクティブなルーム数（matching, card_selecting, questioning, playing）
  const activeRooms = await db
    .select({ count: count() })
    .from(schema.rooms)
    .where(
      sql`${schema.rooms.status} IN ('matching', 'card_selecting', 'questioning', 'playing')`,
    )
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
})
