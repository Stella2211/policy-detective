import { createFactory } from "hono/factory"
import { zValidator } from "@hono/zod-validator"
import { desc } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../db/schema"
import { createLogSchema, getLogsQuerySchema } from "../../schemas/admin"

type Bindings = Cloudflare.Env

const factory = createFactory<{ Bindings: Bindings }>()

/**
 * GET /admin/logs - 管理ログ一覧を取得
 */
export const getLogs = factory.createHandlers(
  zValidator("query", getLogsQuerySchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })

    // クエリパラメータから件数を取得（デフォルト100件）
    const { limit } = c.req.valid("query")

    const logs = await db
      .select()
      .from(schema.adminLogs)
      .orderBy(desc(schema.adminLogs.createdAt))
      .limit(limit)

    return c.json(logs)
  },
)

/**
 * POST /admin/logs - 管理ログを記録
 */
export const createLog = factory.createHandlers(
  zValidator("json", createLogSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const body = c.req.valid("json")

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
  },
)
