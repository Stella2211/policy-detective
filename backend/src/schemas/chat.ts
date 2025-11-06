import { z } from "zod"

/**
 * POST /rooms/:roomId/chat - チャットメッセージ送信のバリデーションスキーマ
 */
export const sendChatMessageSchema = z.object({
  message: z
    .string()
    .min(1, "メッセージは必須です")
    .max(500, "メッセージは500文字以内で入力してください")
    .refine(
      (val) =>
        !/<script|<iframe|javascript:|data:|vbscript:|on\w+=/i.test(val),
      "不正な文字列が含まれています",
    ),
})

/**
 * GET /rooms/:roomId/chat - チャット履歴取得のパラメータバリデーション
 */
export const getChatHistoryParamSchema = z.object({
  roomId: z.string().uuid("有効なルームIDである必要があります"),
})
