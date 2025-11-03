import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { joinRoomByPasswordSchema } from "../../schemas/rooms"
import * as schema from "../../db/schema"

/**
 * POST /rooms/join-by-password - パスワードでルームに参加（探偵用）
 */
export const joinRoomByPassword = factory.createHandlers(
  zValidator("json", joinRoomByPasswordSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const body = c.req.valid("json")

    // パスワードでルームを検索
    const rooms = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.password, body.password))
      .limit(1)

    if (rooms.length === 0) {
      throw new HTTPException(404, { message: "パスワードが正しくありません" })
    }

    const room = rooms[0]

    // ルームの状態確認（matching状態のみ参加可能）
    if (room.status !== "matching") {
      throw new HTTPException(400, { message: "このルームは参加できません" })
    }

    // 現在のプレイヤー数を確認
    const currentPlayers = await db
      .select()
      .from(schema.playerSessions)
      .where(eq(schema.playerSessions.roomId, room.id))

    if (currentPlayers.length >= room.maxPlayers) {
      throw new HTTPException(400, { message: "ルームが満員です" })
    }

    // セッションIDの生成
    const sessionId = crypto.randomUUID()

    // プレイヤーセッションを作成（探偵として）
    const session = await db
      .insert(schema.playerSessions)
      .values({
        id: sessionId,
        roomId: room.id,
        userId: crypto.randomUUID(),
        displayName: body.displayName,
        role: "detective",
        isHost: false,
      })
      .returning()

    return c.json(
      {
        ...session[0],
        roomId: room.id,
        roomName: room.name,
      },
      201,
    )
  },
)
