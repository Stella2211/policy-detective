import { zValidator } from "@hono/zod-validator"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { getChatHistoryParamSchema } from "../../schemas/chat"
import * as schema from "../../db/schema"

// チャット履歴の最大取得件数
const MAX_CHAT_HISTORY = 100

/**
 * GET /rooms/:roomId/chat - チャット履歴を取得
 *
 * TODO: 認証の追加を検討
 * 現在、ルームIDを知っていれば誰でもチャット履歴を取得できます。
 * 将来的には、プレイヤーがそのルームに参加しているかを検証する
 * 認証メカニズムの追加を検討してください。
 */
export const getChatHistory = factory.createHandlers(
  zValidator("param", getChatHistoryParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { roomId } = c.req.valid("param")

    // チャットメッセージを古い順に取得（最新100件のみ）
    const messages = await db
      .select({
        id: schema.chatMessages.id,
        playerId: schema.chatMessages.playerId,
        displayName: schema.chatMessages.displayName,
        role: schema.chatMessages.role,
        message: schema.chatMessages.message,
        createdAt: schema.chatMessages.createdAt,
      })
      .from(schema.chatMessages)
      .where(eq(schema.chatMessages.roomId, roomId))
      .orderBy(schema.chatMessages.createdAt)
      .limit(MAX_CHAT_HISTORY)

    return c.json({ messages })
  },
)
