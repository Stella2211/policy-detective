import { z } from "zod"

/**
 * POST /rooms - ルーム作成のバリデーションスキーマ
 */
export const createRoomSchema = z.object({
  name: z.string().min(1, "ルーム名は必須です").max(100, "ルーム名は100文字以内で入力してください"),
  hostPlayerId: z.string().min(1, "ホストプレイヤーIDは必須です"),
  isPublic: z.boolean().optional().default(true),
  password: z.string().max(100, "パスワードは100文字以内で入力してください").nullable().optional(),
  maxPlayers: z.number().int().min(1, "最大プレイヤー数は1以上である必要があります").max(10, "最大プレイヤー数は10以下である必要があります").optional().default(3),
}).refine(
  (data) => {
    // プライベートルームの場合、パスワードが必須
    if (data.isPublic === false && (!data.password || data.password.length === 0)) {
      return false
    }
    return true
  },
  {
    message: "プライベートルームにはパスワードが必要です",
    path: ["password"], // エラーをpasswordフィールドに関連付ける
  }
)

/**
 * POST /rooms/:id/join - ルーム参加のバリデーションスキーマ
 */
export const joinRoomSchema = z.object({
  displayName: z.string().min(1, "表示名は必須です").max(50, "表示名は50文字以内で入力してください"),
  password: z.string().max(100, "パスワードは100文字以内で入力してください").optional(),
})

/**
 * ルームIDのパラメータバリデーション
 */
export const roomIdParamSchema = z.object({
  id: z.string().uuid("有効なルームIDである必要があります"),
})
