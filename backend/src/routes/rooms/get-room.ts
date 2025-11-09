import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { getImagesBaseUrl } from "../../lib/images"
import { roomIdParamSchema } from "../../schemas/rooms"
import * as schema from "../../db/schema"

/**
 * GET /rooms/:id - ルーム詳細を取得
 */
export const getRoom = factory.createHandlers(
  zValidator("param", roomIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id } = c.req.valid("param")

    const room = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.id, id))
      .limit(1)

    if (room.length === 0) {
      throw new HTTPException(404, { message: "Room not found" })
    }

    // この部屋で使用するカードを取得
    const roomCardsData = await db
      .select({
        id: schema.cards.id,
        title: schema.cards.title,
        description: schema.cards.description,
        imageKey: schema.cards.imageKey,
      })
      .from(schema.roomCards)
      .where(eq(schema.roomCards.roomId, id))
      .innerJoin(schema.cards, eq(schema.roomCards.cardId, schema.cards.id))

    const baseUrl = getImagesBaseUrl(c.env)

    return c.json({
      ...room[0],
      cards: roomCardsData.map((card) => ({
        ...card,
        imageUrl: card.imageKey ? `${baseUrl}/${card.imageKey}` : null,
      })),
    })
  },
)
