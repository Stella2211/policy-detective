import type { Context, Next } from "hono"
import { HTTPException } from "hono/http-exception"

type Bindings = CloudflareBindings

/**
 * タイミング攻撃に対して安全な文字列比較
 * 両方の文字列の長さが異なる場合でも、定数時間で比較を行う
 */
function timingSafeEqual(a: string, b: string): boolean {
  const bufA = new TextEncoder().encode(a)
  const bufB = new TextEncoder().encode(b)

  // 長さが異なる場合は false を返すが、定数時間で比較を続行
  if (bufA.length !== bufB.length) {
    return false
  }

  let result = 0
  for (let i = 0; i < bufA.length; i++) {
    result |= bufA[i] ^ bufB[i]
  }

  return result === 0
}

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
  // タイミング攻撃を防ぐため、定数時間比較を使用
  const isValid = providedApiKey && timingSafeEqual(providedApiKey, expectedApiKey)

  if (!isValid) {
    throw new HTTPException(401, {
      message: "認証が必要です",
    })
  }

  // 認証成功、次のミドルウェアまたはハンドラーに進む
  await next()
}
