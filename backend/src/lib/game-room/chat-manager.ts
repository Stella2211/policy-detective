import type { ChatMessage } from "../../types/websocket"
import type { GameRoomContext } from "./types"
import { broadcast, sendError } from "./message-sender"
import { createDb } from "../database"
import { logError } from "../logger"
import * as schema from "../../db/schema"
import { sendChatMessageSchema } from "../../schemas/chat"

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

  // Zodスキーマでバリデーション
  const validationResult = sendChatMessageSchema.safeParse({
    message: message.message,
  })

  if (!validationResult.success) {
    const errorMessage = validationResult.error.message || "Invalid message"
    sendError(session.socket, errorMessage)
    return
  }

  // 役職が設定されているか確認
  if (!session.info.role) {
    logError(
      ctx.env,
      "handleChatMessage",
      new Error(`Player role not set: ${playerId}`),
    )
    sendError(session.socket, "役職が設定されていません")
    return
  }

  // データベースに保存
  const db = createDb(ctx.env.policy_detective_db)

  try {
    const result = await db
      .insert(schema.chatMessages)
      .values({
        roomId: ctx.roomId,
        playerId: playerId,
        displayName: session.info.displayName,
        role: session.info.role,
        message: message.message,
      })
      .returning()

    if (!result || result.length === 0) {
      sendError(session.socket, "Failed to save message")
      return
    }

    // 全員にブロードキャスト
    broadcast(ctx, {
      type: "chat_message",
      id: result[0].id,
      playerId: playerId,
      displayName: session.info.displayName,
      role: session.info.role,
      message: message.message,
      createdAt: result[0].createdAt,
    })
  } catch (error) {
    logError(ctx.env, "handleChatMessage (save to DB)", error)
    sendError(session.socket, "Failed to send message")
  }
}
