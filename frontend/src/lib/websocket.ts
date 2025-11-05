import { WS_BASE_URL } from "../config/constants"

/**
 * WebSocket URLを生成する
 * @param path - パス（例: "/ws/matchmaking/queue"）
 * @param params - クエリパラメータ（オプション）
 * @returns 完全なWebSocket URL
 */
export function buildWebSocketUrl(
  path: string,
  params?: Record<string, string>,
): string {
  const url = `${WS_BASE_URL}${path}`

  if (!params || Object.keys(params).length === 0) {
    return url
  }

  const queryString = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&")

  return `${url}?${queryString}`
}
