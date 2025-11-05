import { hc } from "hono/client"
import type { AppType } from "../../../backend/src/index"
import { BACKEND_URL } from "../config/constants"

export const client = hc<AppType>(BACKEND_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers)

    // URLを明示的に処理して、BACKEND_URLを確実に使用
    const url = typeof input === "string" ? input : input.toString()
    try {
      // 相対URLの場合、BACKEND_URLと結合
      const urlObj = new URL(url, BACKEND_URL)
      const backendUrlObj = new URL(BACKEND_URL)

      // バックエンドのオリジンと一致することを確認
      if (urlObj.origin !== backendUrlObj.origin) {
        console.warn("異なるオリジンへのリクエスト:", urlObj.origin)
      }
    } catch (error) {
      // URL解析に失敗した場合は警告を出す
      console.error("URL解析エラー:", error)
    }

    return fetch(input, {
      ...init,
      headers,
    })
  },
})
