import type { GameState, PlayerInfo } from "../../types/websocket"

/**
 * WebSocketを持つプレイヤーセッション
 */
export interface PlayerSession {
  socket: WebSocket
  info: PlayerInfo
  userId: string // ユーザーの永続的なID
  ipAddress: string | null // 接続元IPアドレス（警察等の捜査協力用）
}

/**
 * 切断タイマー情報
 */
export interface DisconnectTimerInfo {
  role: "politician" | "detective"
  scheduledAt: number
}

/**
 * マッチングタイムアウトタイマー情報
 */
export interface MatchingTimeoutInfo {
  scheduledAt: number // マッチング開始時刻（ミリ秒）
}

/**
 * AI対戦モードの自動開始コールバック型
 */
export type AutoStartCallback = () => Promise<void>

/**
 * GameRoomのコンテキスト
 * 各マネージャーが必要とする共通の状態とメソッド
 */
export interface GameRoomContext {
  roomId: string
  sessions: Map<string, PlayerSession>
  gameState: GameState | null
  isAiGame: boolean
  aiPoliticianId: string | null
  aiDetectiveId: string | null
  disconnectTimerInfo: DisconnectTimerInfo | null
  matchingTimeoutInfo: MatchingTimeoutInfo | null
  env: Cloudflare.Env
  ctx: DurableObjectState
  setGameState: (gameState: GameState | null) => void
  setIsAiGame: (isAiGame: boolean) => void
  setAiPoliticianId: (id: string | null) => void
  setAiDetectiveId: (id: string | null) => void
  persistGameState: () => Promise<void>
}
