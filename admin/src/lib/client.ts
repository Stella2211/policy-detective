import { hc } from "hono/client"
import type { AppType } from "../../../backend/src/index"

const BACKEND_URL =
  import.meta.env.MODE === "production"
    ? "https://api.policy-detective.starry-night.dev"
    : "http://localhost:8787"

const AUTH_TOKEN_KEY = "admin_auth_token"

/**
 * JWTトークンを取得するヘルパー関数
 */
function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

/**
 * 認証付きfetchヘルパー関数
 */
export async function authenticatedFetch(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const url = `${BACKEND_URL}${path}`
  const headers = new Headers(init?.headers)

  // /admin/ パスの場合、JWTトークンを追加
  if (path.startsWith("/admin/")) {
    const token = getAuthToken()
    if (token) {
      headers.set("Authorization", `Bearer ${token}`)
    }
  }

  return fetch(url, {
    ...init,
    headers,
  })
}

export const client = hc<AppType>(BACKEND_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers)

    // 管理者エンドポイントへのリクエストの場合、JWTトークンを追加
    const url = typeof input === "string" ? input : input.toString()
    try {
      const urlObj = new URL(url, BACKEND_URL)
      const backendUrlObj = new URL(BACKEND_URL)

      // バックエンドのオリジンと一致し、かつ /admin/ パスで始まる場合のみ
      if (
        urlObj.origin === backendUrlObj.origin &&
        urlObj.pathname.startsWith("/admin/")
      ) {
        const token = getAuthToken()
        if (token) {
          headers.set("Authorization", `Bearer ${token}`)
        }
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

export { AUTH_TOKEN_KEY }
