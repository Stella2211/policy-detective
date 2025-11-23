import type { ChatMessage } from "../../types/websocket"
import type { GameRoomContext } from "./types"
import { broadcast, sendError } from "./message-sender"
import { createDb } from "../database"
import { logError } from "../logger"
import * as schema from "../../db/schema"
import { sendChatMessageSchema } from "../../schemas/chat"
import { eq } from "drizzle-orm"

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

  // AI検閲: チャットメッセージの内容をチェック
  const db = createDb(ctx.env.policy_detective_db)

  try {
    // このルームで使用可能なカード一覧を取得
    const roomCardsData = await db
      .select({
        card: schema.cards,
      })
      .from(schema.roomCards)
      .innerJoin(schema.cards, eq(schema.roomCards.cardId, schema.cards.id))
      .where(eq(schema.roomCards.roomId, ctx.roomId))

    const availableCards = roomCardsData.map((rc) => rc.card)

    // Gemini APIで検閲
    const { moderateContent } = await import("../gemini")
    const moderationResult = await moderateContent({
      apiKey: ctx.env.GEMINI_API_KEY,
      content: message.message,
      availableCards,
      env: ctx.env,
    })

    if (moderationResult.isViolation) {
      // 違反タイプに応じたエラーメッセージを生成
      let errorMessage = "このメッセージは送信できません。"
      switch (moderationResult.violationType) {
        case "sensitive":
          errorMessage =
            "センシティブな内容が含まれているため、このメッセージは送信できません。"
          break
        case "spam":
          errorMessage =
            "スパムまたは不適切な内容が含まれているため、このメッセージは送信できません。"
          break
        case "card_related":
          errorMessage =
            "カードに関する直接的な内容は禁止されています。より一般的な会話をお願いします。"
          break
      }

      sendError(session.socket, errorMessage)
      return
    }
  } catch (error) {
    // AI検閲に失敗した場合はログに記録して通常処理を続行
    logError(
      ctx.env,
      "handleChatMessage (AI moderation)",
      new Error(
        `Failed to moderate chat message: "${message.message}". Error: ${error}`,
      ),
    )
    // 検閲失敗時は通常処理を続行（偽陽性を避ける）
  }

  // データベースに保存
  try {
    const result = await db
      .insert(schema.chatMessages)
      .values({
        roomId: ctx.roomId,
        playerId: playerId,
        displayName: session.info.displayName,
        role: session.info.role,
        message: message.message,
        ipAddress: session.ipAddress, // 接続元IPアドレスを記録（警察等の捜査協力用）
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
