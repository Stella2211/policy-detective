import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { count, eq } from "drizzle-orm"
import { z } from "zod"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import { addImageUrl, getImagesBaseUrl } from "../../../lib/images"
import { logError } from "../../../lib/logger"
import * as schema from "../../../db/schema"
import type { GameState } from "../../../types/websocket"

const roomIdParamSchema = z.object({
  roomId: z.string().uuid(),
})

/**
 * GET /admin/rooms/:roomId - ルーム詳細を取得
 */
export const getAdminRoomDetail = factory.createHandlers(
  zValidator("param", roomIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { roomId } = c.req.valid("param")
    const baseUrl = getImagesBaseUrl(c.env)

    // ルーム情報を取得
    const room = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.id, roomId))
      .then((result) => result[0])

    if (!room) {
      throw new HTTPException(404, { message: "ルームが見つかりません" })
    }

    // プレイヤー一覧を取得
    const players = await db
      .select()
      .from(schema.playerSessions)
      .where(eq(schema.playerSessions.roomId, roomId))

    // カード一覧を取得
    const roomCardsData = await db
      .select({
        card: schema.cards,
      })
      .from(schema.roomCards)
      .leftJoin(schema.cards, eq(schema.roomCards.cardId, schema.cards.id))
      .where(eq(schema.roomCards.roomId, roomId))

    const cards = roomCardsData
      .map((item) => item.card)
      .filter((card): card is typeof schema.cards.$inferSelect => card !== null)
      .map((card) => addImageUrl(card, baseUrl))

    // Durable Objectからゲーム状態を取得
    let gameState: GameState | null = null
    try {
      // GameRoom Durable Objectにアクセス
      const id = c.env.GAME_ROOM.idFromName(roomId)
      const stub = c.env.GAME_ROOM.get(id)

      // ゲーム状態を取得するための内部APIを呼び出し
      const response = await stub.fetch(
        new Request(`https://internal/admin-get-state`, {
          method: "GET",
        }),
      )

      if (response.ok) {
        const data = await response.json<{ gameState: GameState | null }>()
        gameState = data.gameState
      }
    } catch (error) {
      logError(c.env, "GET /admin/rooms/:roomId (fetch game state)", error)
      // ゲーム状態が取得できなくてもエラーにはしない
    }

    return c.json({
      ...room,
      players,
      cards,
      gameState,
    })
  },
)
