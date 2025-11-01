import { z } from "zod"

/**
 * POST /admin/logs - ログ記録のバリデーションスキーマ
 */
export const createLogSchema = z.object({
  action: z.string().min(1, "アクションは必須です").max(100, "アクションは100文字以内で入力してください"),
  details: z.record(z.unknown()).optional(), // JSON形式の詳細情報（任意の構造）
})

/**
 * GET /admin/logs - ログ取得のクエリパラメータバリデーション
 */
export const getLogsQuerySchema = z.object({
  limit: z.string().regex(/^\d+$/, "limitは数値である必要があります").transform(Number).pipe(
    z.number().int().positive("limitは正の整数である必要があります").max(1000, "limitは1000以下である必要があります")
  ).optional().default("100"),
})
