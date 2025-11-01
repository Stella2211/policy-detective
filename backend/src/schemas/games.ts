import { z } from "zod"

/**
 * POST /games - ゲーム作成のバリデーションスキーマ
 */
export const createGameSchema = z.object({
  roomId: z.string().uuid("有効なルームIDである必要があります"),
  selectedCardId: z.number().int().positive("カードIDは正の整数である必要があります"),
  politicianPlayerId: z.string().min(1, "政治家プレイヤーIDは必須です"),
  detectivePlayerIds: z.array(z.string().min(1, "探偵プレイヤーIDは必須です")).min(1, "少なくとも1人の探偵が必要です").max(3, "探偵は最大3人までです"),
})

/**
 * PUT /games/:id - ゲーム更新のバリデーションスキーマ
 */
export const updateGameSchema = z.object({
  questionsCount: z.number().int().min(0, "質問数は0以上である必要があります").max(3, "質問数は3以下である必要があります"),
  result: z.enum(["detective_win", "politician_win"], {
    errorMap: () => ({ message: "結果は 'detective_win' または 'politician_win' である必要があります" }),
  }),
  guessedCardId: z.number().int().positive("推測されたカードIDは正の整数である必要があります").nullable(),
  finishedAt: z.string().datetime("有効な日時形式である必要があります").optional(),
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
