import type { ChatMessage } from "../../types/websocket"
import type { GameRoomContext } from "./types"
import { broadcast, sendError } from "./message-sender"
import { createDb } from "../database"
import * as schema from "../../db/schema"

/**
 * チャットメッセージを処理
 */
export async function handleChatMessage(
  ctx: GameRoomContext,
  playerId: string,
  message: ChatMessage,
): Promise<void> {
  const session = ctx.sessions.get(playerId)

  if (!session) {
    return
  }

  if (!ctx.gameState) {
    sendError(session.socket, "Game not started")
    return
  }

  // メッセージが空でないことを確認
  if (!message.message || message.message.trim().length === 0) {
    sendError(session.socket, "Message cannot be empty")
    return
  }

  // メッセージの長さ制限（500文字）
  if (message.message.length > 500) {
    sendError(session.socket, "Message is too long (max 500 characters)")
    return
  }

  // データベースに保存
  const db = createDb(ctx.env.policy_detective_db)
  const result = await db
    .insert(schema.chatMessages)
    .values({
      roomId: ctx.roomId,
      playerId: playerId,
      displayName: session.info.displayName,
      role: session.info.role || "detective",
      message: message.message,
    })
    .returning()

  // 全員にブロードキャスト
  broadcast(ctx, {
    type: "chat_message",
    id: result[0].id,
    playerId: playerId,
    displayName: session.info.displayName,
    role: session.info.role || "detective",
    message: message.message,
    createdAt: result[0].createdAt,
  })
}
