import { zValidator } from "@hono/zod-validator"
import { desc } from "drizzle-orm"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import { getLogsQuerySchema } from "../../../schemas/admin"
import * as schema from "../../../db/schema"

/**
 * GET /admin/logs - 管理ログ一覧を取得
 */
export const getLogs = factory.createHandlers(
  zValidator("query", getLogsQuerySchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)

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
