import type { Context, Next } from "hono"
import { HTTPException } from "hono/http-exception"

type Bindings = CloudflareBindings

/**
 * 管理者APIキー認証ミドルウェア
 * X-Admin-API-Keyヘッダーをチェックし、環境変数ADMIN_API_KEYと照合する
 */
export const adminAuth = async (
  c: Context<{ Bindings: Bindings }>,
  next: Next,
) => {
  // 環境変数からAPIキーを取得
  const expectedApiKey = c.env.ADMIN_API_KEY

  // APIキーが設定されていない場合はエラー
  if (!expectedApiKey) {
    throw new HTTPException(500, {
      message: "サーバー設定エラー: ADMIN_API_KEYが設定されていません",
    })
  }

  // リクエストヘッダーからAPIキーを取得
  const providedApiKey = c.req.header("X-Admin-API-Key")

  // APIキーが提供されていない、または一致しない場合
  if (!providedApiKey || providedApiKey !== expectedApiKey) {
    throw new HTTPException(401, {
      message: "認証が必要です",
    })
  }

  // 認証成功、次のミドルウェアまたはハンドラーに進む
  await next()
}
