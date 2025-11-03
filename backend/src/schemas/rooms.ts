import { z } from "zod"

/**
 * POST /rooms - ルーム作成のバリデーションスキーマ
 */
export const createRoomSchema = z.object({
  hostPlayerId: z.string().min(1, "ホストプレイヤーIDは必須です"),
  displayName: z
    .string()
    .min(1, "表示名は必須です")
    .max(50, "表示名は50文字以内で入力してください"),
  withPassword: z.boolean().optional().default(false), // パスワード保護するか
  maxPlayers: z
    .number()
    .int()
    .min(1, "最大プレイヤー数は1以上である必要があります")
    .max(10, "最大プレイヤー数は10以下である必要があります")
    .optional()
    .default(3),
  isAiGame: z.boolean().optional().default(false), // AI対戦モードか
  hostRole: z
    .enum(["politician", "detective"])
    .optional()
    .default("politician"), // ホストの役職（AI対戦時に使用）
})

/**
 * POST /rooms/join-by-password - パスワードでルーム参加のバリデーションスキーマ
 */
export const joinRoomByPasswordSchema = z.object({
  displayName: z
    .string()
    .min(1, "表示名は必須です")
    .max(50, "表示名は50文字以内で入力してください"),
  password: z.string().length(8, "パスワードは8桁である必要があります"),
})

/**
 * POST /rooms/random-match - ランダムマッチングのバリデーションスキーマ
 */
export const randomMatchSchema = z.object({
  displayName: z
    .string()
    .min(1, "表示名は必須です")
    .max(50, "表示名は50文字以内で入力してください"),
  userId: z.string().min(1, "ユーザーIDは必須です"),
})

/**
 * ルームIDのパラメータバリデーション
 */
export const roomIdParamSchema = z.object({
  id: z.string().uuid("有効なルームIDである必要があります"),
})
