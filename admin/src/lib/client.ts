import { hc } from "hono/client"
import type { AppType } from "../../../backend/src/index"

const BACKEND_URL =
  import.meta.env.MODE === "production"
    ? "https://api.policy-detective.starry-night.dev"
    : "http://localhost:8787"

const ADMIN_API_KEY = import.meta.env.VITE_ADMIN_API_KEY

// APIキーが設定されていない場合は警告を出す
if (!ADMIN_API_KEY) {
  console.error("警告: VITE_ADMIN_API_KEY が設定されていません。管理画面APIを使用できません。")
  if (import.meta.env.MODE === "production") {
    throw new Error("本番環境では VITE_ADMIN_API_KEY の設定が必須です")
  }
}

export const client = hc<AppType>(BACKEND_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers)

    // 管理者エンドポイントへのリクエストの場合、APIキーを追加
    // セキュリティ: バックエンドURLへのリクエストで、かつ /admin/ パスの場合のみAPIキーを付与
    const url = typeof input === "string" ? input : input.toString()
    try {
      const urlObj = new URL(url, BACKEND_URL)
      const backendUrlObj = new URL(BACKEND_URL)

      // バックエンドのオリジンと一致し、かつ /admin/ パスで始まる場合のみ
      if (
        urlObj.origin === backendUrlObj.origin &&
        urlObj.pathname.startsWith("/admin/") &&
        ADMIN_API_KEY
      ) {
        headers.set("X-Admin-API-Key", ADMIN_API_KEY)
      }
    } catch (error) {
      // URL解析に失敗した場合は何もしない（フォールバック）
      console.error("URL解析エラー:", error)
    }

    return fetch(input, {
      ...init,
      headers,
    })
  },
})
