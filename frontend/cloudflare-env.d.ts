  /**
 * Cloudflare環境変数の型定義（backend参照用）
 * frontendから backendの型をインポートする際に必要
 */
declare namespace Cloudflare {
  interface Env {
    policy_detective_db: D1Database
    GAME_ROOM: DurableObjectNamespace
    MATCHMAKING_QUEUE: DurableObjectNamespace
    JWT_SECRET: string
    DISCORD_WEBHOOK_URL: string
    GEMINI_API_KEY: string
    ENVIRONMENT: string
    ASSETS: Fetcher
  }
}

// 必要なCloudflare型の簡易定義
declare interface D1Database {
  prepare(query: string): D1PreparedStatement
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>
  dump(): Promise<ArrayBuffer>
  exec(query: string): Promise<D1ExecResult>
}

declare interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement
  first<T = unknown>(colName?: string): Promise<T | null>
  run<T = unknown>(): Promise<D1Result<T>>
  all<T = unknown>(): Promise<D1Result<T>>
  raw<T = unknown[]>(): Promise<T[]>
}

declare interface D1Result<T = unknown> {
  results?: T[]
  success: boolean
  error?: string
  meta: {
    duration: number
    rows_read: number
    rows_written: number
  }
}

declare interface D1ExecResult {
  count: number
  duration: number
}

declare interface DurableObjectNamespace {
  idFromName(name: string): DurableObjectId
  idFromString(id: string): DurableObjectId
  newUniqueId(options?: { jurisdiction?: string }): DurableObjectId
  get(id: DurableObjectId): DurableObjectStub
}

declare interface DurableObjectId {
  toString(): string
  equals(other: DurableObjectId): boolean
}

declare interface DurableObjectStub {
  fetch(request: Request): Promise<Response>
}

declare interface Fetcher {
  fetch(input: RequestInfo, init?: RequestInit): Promise<Response>
}
