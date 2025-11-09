import { logError } from "../logger"
import type { ServerMessage } from "../../types/websocket"
import type { GameRoomContext } from "./types"

/**
 * 全プレイヤーにメッセージをブロードキャスト
 * @param ctx GameRoomのコンテキスト
 * @param message 送信するメッセージ
 * @param excludePlayerId 除外するプレイヤーID（オプション）
 * @param onDisconnect 切断検知時のコールバック
 */
export function broadcast(
  ctx: GameRoomContext,
  message: ServerMessage,
  excludePlayerId?: string,
  onDisconnect?: (playerId: string) => void,
): void {
  const disconnectedPlayerIds: string[] = []

  for (const [playerId, session] of ctx.sessions) {
    if (excludePlayerId && playerId === excludePlayerId) {
      continue
    }

    // WebSocketが完全に閉じている場合のみ切断と判断
    if (
      session.socket.readyState === WebSocket.CLOSED ||
      session.socket.readyState === WebSocket.CLOSING
    ) {
      disconnectedPlayerIds.push(playerId)
      continue
    }

    // OPEN状態でない場合（CONNECTING等）はスキップ
    if (session.socket.readyState !== WebSocket.OPEN) {
      continue
    }

    try {
      session.socket.send(JSON.stringify(message))
    } catch (error) {
      logError(ctx.env, `broadcast to player ${playerId}`, error)
      disconnectedPlayerIds.push(playerId)
    }
  }

  // 切断されたセッションを通知
  if (onDisconnect) {
    for (const playerId of disconnectedPlayerIds) {
      onDisconnect(playerId)
    }
  }
}

/**
 * 特定のプレイヤーにメッセージを送信
 * @param ctx GameRoomのコンテキスト
 * @param playerId 送信先プレイヤーID
 * @param message 送信するメッセージ
 * @param onDisconnect 切断検知時のコールバック
 */
export function sendToPlayer(
  ctx: GameRoomContext,
  playerId: string,
  message: ServerMessage,
  onDisconnect?: (playerId: string) => void,
): void {
  const session = ctx.sessions.get(playerId)
  if (!session) return

  // WebSocketが完全に閉じている場合のみ切断と判断
  if (
    session.socket.readyState === WebSocket.CLOSED ||
    session.socket.readyState === WebSocket.CLOSING
  ) {
    onDisconnect?.(playerId)
    return
  }

  // OPEN状態でない場合（CONNECTING等）はスキップ
  if (session.socket.readyState !== WebSocket.OPEN) {
    return
  }

  try {
    session.socket.send(JSON.stringify(message))
  } catch (error) {
    logError(ctx.env, `sendToPlayer ${playerId}`, error)
    onDisconnect?.(playerId)
  }
}

/**
 * エラーメッセージを送信
 * @param socket WebSocketインスタンス
 * @param message エラーメッセージ
 */
export function sendError(
  socket: WebSocket | undefined,
  message: string,
): void {
  if (socket) {
    try {
      socket.send(
        JSON.stringify({
          type: "error",
          message,
        }),
      )
    } catch {
      // Ignore
    }
  }
}

/**
 * プレイヤーリスト更新を全員に送信
 * @param ctx GameRoomのコンテキスト
 * @param onDisconnect 切断検知時のコールバック
 */
export function broadcastPlayersUpdate(
  ctx: GameRoomContext,
  onDisconnect?: (playerId: string) => void,
): void {
  if (!ctx.gameState) return

  const players = Array.from(ctx.sessions.values()).map(
    (session) => session.info,
  )

  broadcast(
    ctx,
    {
      type: "players_update",
      players,
      gameState: ctx.gameState,
    },
    undefined,
    onDisconnect,
  )
}
