import { lt } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import * as schema from "../../db/schema"

/**
 * POST /admin/auth/cleanup-codes
 * 期限切れの認証コードを削除（24時間以上前に期限切れになったもの）
 */
export const cleanupAuthCodes = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)

  // 24時間以上前に期限切れになった認証コードを削除
  const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const result = await db
    .delete(schema.authCodes)
    .where(lt(schema.authCodes.expiresAt, cutoffTime))
    .returning()

  return c.json({
    message: `${result.length}件の期限切れ認証コードを削除しました`,
    deletedCount: result.length,
  })
})
