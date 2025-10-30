import type { Context } from "hono"
import { count, desc, eq, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"

type Bindings = CloudflareBindings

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
