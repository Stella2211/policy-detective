import type { Context } from "hono"
import type { Bindings } from "./types"

/**
 * リクエストからIPアドレスを取得
 * Cloudflare経由の場合はCF-Connecting-IP、それ以外はX-Forwarded-Forを使用
 * @param c - Honoのコンテキスト
 * @returns IPアドレス（取得できない場合はnull）
 */
export function getClientIp(c: Context<{ Bindings: Bindings }>): string | null {
  return (
    c.req.header("CF-Connecting-IP") ||
    c.req.header("X-Forwarded-For") ||
    c.req.header("cf-connecting-ip") ||
    null
  )
}

/**
 * リクエストからUser-Agentを取得
 * @param c - Honoのコンテキスト
 * @returns User-Agent（取得できない場合はnull）
 */
export function getUserAgent(
  c: Context<{ Bindings: Bindings }>,
): string | null {
  return c.req.header("User-Agent") || c.req.header("user-agent") || null
}
