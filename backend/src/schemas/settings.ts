import { z } from "zod"

/**
 * 設定更新のリクエストボディスキーマ
 */
export const updateSettingSchema = z.object({
  value: z.string().nullable(),
})
