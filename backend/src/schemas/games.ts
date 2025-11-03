import { z } from "zod"

/**
 * POST /games - ゲーム作成のバリデーションスキーマ
 */
export const createGameSchema = z.object({
  roomId: z.string().uuid("有効なルームIDである必要があります"),
  selectedCardId: z
    .number()
    .int()
    .positive("カードIDは正の整数である必要があります"),
  politicianPlayerId: z.string().min(1, "政治家プレイヤーIDは必須です"),
  detectivePlayerIds: z
    .array(z.string().min(1, "探偵プレイヤーIDは必須です"))
    .min(1, "少なくとも1人の探偵が必要です")
    .max(3, "探偵は最大3人までです"),
})

/**
 * PUT /games/:id - ゲーム更新のバリデーションスキーマ
 */
export const updateGameSchema = z.object({
  questionsCount: z.number().int().min(0).max(3),
  result: z.enum(["detective_win", "politician_win"]),
  guessedCardId: z.number().int().positive().nullable(),
  finishedAt: z.string().datetime().optional(),
})

/**
 * ゲームIDのパラメータバリデーション（UUID形式）
 */
export const gameIdParamSchema = z.object({
  id: z.string().uuid("有効なゲームIDである必要があります"),
})

/**
 * 管理者用ゲームIDのパラメータバリデーション（UUID形式）
 * /admin/games/:id エンドポイント用
 */
export const adminGameIdParamSchema = z.object({
  id: z.string().uuid("有効なゲームIDである必要があります"),
})
