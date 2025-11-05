import { zValidator } from "@hono/zod-validator"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import { getClientIp, getUserAgent } from "../../../lib/request-helpers"
import { createLogSchema } from "../../../schemas/admin"
import * as schema from "../../../db/schema"

/**
 * POST /admin/logs - 管理ログを記録
 */
export const createLog = factory.createHandlers(
  zValidator("json", createLogSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const body = c.req.valid("json")

    // クライアントのIPアドレスとUser-Agentを取得
    const ipAddress = getClientIp(c)
    const userAgent = getUserAgent(c)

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
