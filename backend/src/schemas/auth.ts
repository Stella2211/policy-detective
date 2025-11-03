import { z } from "zod"

/**
 * POST /auth/verify-code - 認証コード検証のバリデーションスキーマ
 */
export const verifyAuthCodeSchema = z.object({
  code: z
    .string()
    .regex(
      /^[A-Z0-9]{8}$/,
      "認証コードは8桁の英数字（大文字）である必要があります",
    ),
})

/**
 * POST /auth/verify-token - トークン検証のバリデーションスキーマ
 */
export const verifyTokenSchema = z.object({
  token: z.string().min(1, "トークンは必須です"),
})
