import { hc } from "hono/client"
import type { AppType } from "../../../backend/src/index"

const BACKEND_URL =
  import.meta.env.MODE === "production"
    ? "https://api.policy-detective.starry-night.dev"
    : "http://localhost:8787"

const ADMIN_API_KEY = import.meta.env.VITE_ADMIN_API_KEY || ""

export const client = hc<AppType>(BACKEND_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers)

    // 管理者エンドポイントへのリクエストの場合、APIキーを追加
    const url = typeof input === "string" ? input : input.toString()
    if (url.includes("/admin/")) {
      headers.set("X-Admin-API-Key", ADMIN_API_KEY)
    }

    return fetch(input, {
      ...init,
      headers,
    })
  },
})
