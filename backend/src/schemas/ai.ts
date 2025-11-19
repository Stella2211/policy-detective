import { z } from "zod"

/**
 * POST /rooms/:roomId/suggest-question - AI質問候補生成のバリデーションスキーマ
 */
export const suggestQuestionSchema = z.object({
  roomId: z.string().uuid("有効なルームIDである必要があります"),
})
