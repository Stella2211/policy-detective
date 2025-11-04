import type { Context, Next } from "hono"
import { HTTPException } from "hono/http-exception"
import { verify } from "hono/jwt"
import type { Bindings } from "../lib/types"

/**
 * JWT認証ミドルウェア
 * Authorizationヘッダーからベアラートークンを取得し、JWTを検証する
 */
export const jwtAuth = async (
  c: Context<{ Bindings: Bindings }>,
  next: Next,
) => {
  // JWT Secretを取得
  const jwtSecret = c.env.JWT_SECRET
  if (!jwtSecret) {
    throw new HTTPException(500, {
      message: "サーバー設定エラー: JWT_SECRETが設定されていません",
    })
  }

  // Authorizationヘッダーを取得
  const authHeader = c.req.header("Authorization")
  if (!authHeader) {
    throw new HTTPException(401, {
      message: "認証が必要です: Authorizationヘッダーが見つかりません",
    })
  }

  // Bearer トークンのフォーマットチェック
  const parts = authHeader.split(" ")
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    throw new HTTPException(401, {
      message: "認証が必要です: 無効なAuthorizationヘッダー形式",
    })
  }

  const token = parts[1]

  try {
    // JWTトークンを検証
    const payload = await verify(token, jwtSecret)

    // subjectが"admin"であることを確認
    if (payload.sub !== "admin") {
      throw new HTTPException(403, {
        message: "権限がありません",
      })
    }

    // 検証成功、次のミドルウェアまたはハンドラーに進む
    await next()
  } catch (error) {
    // JWT検証エラー（期限切れ、署名不正など）
    if (error instanceof HTTPException) {
      throw error
    }
    throw new HTTPException(401, {
      message: "無効または期限切れのトークンです",
    })
  }
}
