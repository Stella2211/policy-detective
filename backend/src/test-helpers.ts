/**
 * テスト用のヘルパー関数と型定義
 */

import { SELF } from "cloudflare:test"
import { hc } from "hono/client"
import type * as schema from "./db/schema"
import type { AppType } from "./index"

/**
 * 型安全なAPIクライアント（テスト用）
 */
export const testClient = hc<AppType>("http://localhost", {
  fetch: SELF.fetch.bind(SELF),
})

/**
 * 認証付きAPIクライアントを作成
 * @param token JWTトークン
 */
export function createAuthClient(token: string) {
  return hc<AppType>("http://localhost:8787", {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      headers.set("Authorization", `Bearer ${token}`)
      return SELF.fetch(input, { ...init, headers })
    },
  })
}

/**
 * テスト用の有効なJWTトークンを取得
 * Discord Webhookを呼び出さずに、直接DBに認証コードを作成
 */
export async function getValidTestToken(): Promise<string> {
  // DBに直接認証コードを挿入（Discord Webhookを呼び出さない）
  const { env } = await import("cloudflare:test")
  const { drizzle } = await import("drizzle-orm/d1")
  const schema = await import("./db/schema")
  const { generateAuthCode } = await import("./lib/auth-code")

  const db = drizzle(env.policy_detective_db, { schema })

  // 8桁の認証コードを生成
  const code = generateAuthCode()

  // 15分後の有効期限を設定
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000)

  // DBに直接挿入（Discord Webhookを呼び出さない）
  await db.insert(schema.authCodes).values({
    code,
    isUsed: false,
    expiresAt,
  })

  // 認証コードを検証してトークンを取得
  const verifyResponse = await testClient.auth["verify-code"].$post({
    json: { code },
  })

  if (verifyResponse.status !== 200) {
    throw new Error("Failed to verify auth code")
  }

  const data = await verifyResponse.json()
  return data.token
}

/**
 * カードレスポンス型
 */
export type CardResponse = typeof schema.cards.$inferSelect & {
  imageUrl: string | null
}

/**
 * ルームレスポンス型
 */
export type RoomResponse = typeof schema.rooms.$inferSelect & {
  cardIds: number[]
}

/**
 * プレイヤーセッションレスポンス型
 */
export type PlayerSessionResponse = typeof schema.playerSessions.$inferSelect

/**
 * エラーレスポンス型
 */
export interface ErrorResponse {
  error: string
}

/**
 * 認証コード生成レスポンス型
 */
export interface AuthCodeResponse {
  message: string
}

/**
 * トークンレスポンス型
 */
export interface TokenResponse {
  token: string
}

/**
 * トークン検証レスポンス型
 */
export interface TokenVerifyResponse {
  valid: boolean
}

/**
 * JSONレスポンスをパースして型ガードを適用
 */
export async function parseJsonResponse<T>(
  response: Response,
  validator: (data: unknown) => data is T,
): Promise<T> {
  const data: unknown = await response.json()
  if (!validator(data)) {
    throw new Error("Invalid response format")
  }
  return data
}

/**
 * オブジェクトが指定されたキーを持つかチェック
 */
export function hasProperty<K extends string>(
  obj: unknown,
  key: K,
): obj is Record<K, unknown> {
  return typeof obj === "object" && obj !== null && key in obj
}

/**
 * オブジェクトが指定された複数のキーを持つかチェック
 */
export function hasProperties<K extends string>(
  obj: unknown,
  keys: K[],
): obj is Record<K, unknown> {
  if (typeof obj !== "object" || obj === null) {
    return false
  }
  return keys.every((key) => key in obj)
}

/**
 * 配列かどうかをチェック
 */
export function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value)
}

/**
 * カード配列の型ガード
 */
export function isCardArray(value: unknown): value is CardResponse[] {
  return (
    isArray(value) &&
    value.every(
      (item) =>
        hasProperties(item, ["id", "title", "description"]) &&
        typeof item.id === "number" &&
        typeof item.title === "string" &&
        typeof item.description === "string",
    )
  )
}

/**
 * カードの型ガード
 */
export function isCard(value: unknown): value is CardResponse {
  if (!hasProperties(value, ["id", "title", "description"])) {
    return false
  }
  return (
    typeof value.id === "number" &&
    typeof value.title === "string" &&
    typeof value.description === "string"
  )
}

/**
 * ルーム配列の型ガード
 */
export function isRoomArray(value: unknown): value is RoomResponse[] {
  return (
    isArray(value) &&
    value.every(
      (item) =>
        hasProperties(item, ["id", "name", "status"]) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.status === "string",
    )
  )
}

/**
 * ルームの型ガード
 */
export function isRoom(value: unknown): value is RoomResponse {
  if (!hasProperties(value, ["id", "name", "status"])) {
    return false
  }
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.status === "string"
  )
}

/**
 * プレイヤーセッションの型ガード
 */
export function isPlayerSession(
  value: unknown,
): value is PlayerSessionResponse {
  if (!hasProperties(value, ["id", "roomId", "displayName", "role"])) {
    return false
  }
  return (
    typeof value.id === "string" &&
    typeof value.roomId === "string" &&
    typeof value.displayName === "string" &&
    typeof value.role === "string"
  )
}

/**
 * エラーレスポンスの型ガード
 */
export function isErrorResponse(value: unknown): value is ErrorResponse {
  return hasProperty(value, "error") && typeof value.error === "string"
}

/**
 * 認証コードレスポンスの型ガード
 */
export function isAuthCodeResponse(value: unknown): value is AuthCodeResponse {
  return hasProperty(value, "message") && typeof value.message === "string"
}

/**
 * トークンレスポンスの型ガード
 */
export function isTokenResponse(value: unknown): value is TokenResponse {
  return hasProperty(value, "token") && typeof value.token === "string"
}

/**
 * トークン検証レスポンスの型ガード
 */
export function isTokenVerifyResponse(
  value: unknown,
): value is TokenVerifyResponse {
  return hasProperty(value, "valid") && typeof value.valid === "boolean"
}

/**
 * 成功レスポンスの型ガード（汎用）
 */
export function isSuccessResponse(
  value: unknown,
): value is { message: string } {
  return hasProperty(value, "message") && typeof value.message === "string"
}
