import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { and, eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { randomMatchSchema } from "../../schemas/rooms"
import * as schema from "../../db/schema"

/**
 * POST /rooms/random-match - ランダムマッチング（探偵用）
 */
export const randomMatch = factory.createHandlers(
  zValidator("json", randomMatchSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const body = c.req.valid("json")

    // matching状態の公開ルームを検索（AI対戦用の部屋を除外）
    const availableRooms = await db
      .select()
      .from(schema.rooms)
      .where(
        and(
          eq(schema.rooms.status, "matching"),
          eq(schema.rooms.isPublic, true),
          eq(schema.rooms.isAiGame, false),
        ),
      )

    if (availableRooms.length === 0) {
      throw new HTTPException(404, { message: "利用可能なルームがありません" })
    }

    // 各ルームの現在のプレイヤー数を取得
    const roomsWithPlayerCount = await Promise.all(
      availableRooms.map(async (room) => {
        const players = await db
          .select()
          .from(schema.playerSessions)
          .where(eq(schema.playerSessions.roomId, room.id))

        return {
          room,
          playerCount: players.length,
        }
      }),
    )

    // 満員でないルームをフィルタリング
    const joinableRooms = roomsWithPlayerCount.filter(
      ({ room, playerCount }) => playerCount < room.maxPlayers,
    )

    if (joinableRooms.length === 0) {
      throw new HTTPException(404, { message: "すべてのルームが満員です" })
    }

    // プレイヤー数が最も少ないルームを選択
    const targetRoom = joinableRooms.reduce((min, current) =>
      current.playerCount < min.playerCount ? current : min,
    )

    // セッションIDの生成
    const sessionId = crypto.randomUUID()

    // プレイヤーセッションを作成（探偵として）
    const session = await db
      .insert(schema.playerSessions)
      .values({
        id: sessionId,
        roomId: targetRoom.room.id,
        userId: body.userId,
        displayName: body.displayName,
        role: "detective",
        isHost: false,
      })
      .returning()

    return c.json(
      {
        ...session[0],
        roomId: targetRoom.room.id,
        roomName: targetRoom.room.name,
      },
      201,
    )
  },
)
