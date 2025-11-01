import type { Context } from "hono"
import { desc } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../db/schema"

type Bindings = CloudflareBindings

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
