import { z } from "zod"

/**
 * POST /admin/logs - ログ記録のバリデーションスキーマ
 */
export const createLogSchema = z.object({
  action: z.string().min(1).max(100),
  details: z.record(z.string(), z.unknown()).optional(),
})

/**
 * GET /admin/logs - ログ取得のクエリパラメータバリデーション
 */
export const getLogsQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(1000).default(100),
})
